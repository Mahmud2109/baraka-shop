import base64
import binascii
import io
import json
import os
import random
import re
import threading
import time
import urllib.request
import uuid
from html import escape as html_escape
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import F
from django.http import HttpResponse
from django.utils import timezone
from PIL import Image, UnidentifiedImageError
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Order, OrderItem, Product, PromoCode, Question, Review, Seller, UserProfile
from .permissions import IsAdminRole
from .throttles import AlertRateThrottle, AuthRateThrottle, RegisterRateThrottle, UgcRateThrottle, UploadRateThrottle
from .services.telegram import (
    STATUS_LABELS,
    STATUS_PROGRESS,
    format_sum,
    notify_admin,
    notify_user,
    resolve_public_image_url,
)
from .serializers import (
    OrderSerializer,
    ProductSerializer,
    PromoSerializer,
    QuestionSerializer,
    ReviewSerializer,
    SellerSerializer,
    serialize_user,
)

VALID_CATEGORIES = ('Электроника', 'Одежда', 'Красота', 'Дом', 'Спорт')
VALID_PAYMENT_METHODS = ('card', 'cash', 'installment')
VALID_BADGES = ('Хит', 'Новинка', 'Sale')
IMAGE_URL_RE = re.compile(r'^(https?://|/media/)')
HEX_COLOR_RE = re.compile(r'^#[0-9A-Fa-f]{3,8}$')
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
PHONE_RE = re.compile(r'^\+998\d{9}$')


def _uid(prefix):
    return f"{prefix}-{int(time.time() * 1000)}{uuid.uuid4().hex[:6]}"


def _safe_int(value, default=None):
    if value is None or value == '':
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


def _normalize_phone(raw):
    cleaned = re.sub(r'[\s\-()]+', '', str(raw or '').strip())
    return cleaned


def _get_or_create_profile(user):
    profile, _ = UserProfile.objects.get_or_create(user=user, defaults={'phone': user.username})
    return profile


def _is_admin_user(user):
    if not user or not user.is_authenticated:
        return False
    if user.is_staff:
        return True
    profile = getattr(user, 'profile', None)
    return bool(profile and profile.role == 'admin')


def _restore_cancelled_order(order):
    """Restore stock, seller order counts, and bonus balance when an order is cancelled."""
    items = list(order.items.select_related('product', 'seller'))
    seen_sellers = set()
    for it in items:
        if it.product_id:
            Product.objects.filter(id=it.product_id).update(stock=F('stock') + it.qty)
        if it.seller_id and it.seller_id not in seen_sellers:
            seen_sellers.add(it.seller_id)
            Seller.objects.filter(id=it.seller_id, orders__gt=0).update(orders=F('orders') - 1)
    profile = _get_or_create_profile(order.user)
    profile.bonus = max(0, profile.bonus + order.bonus_used - order.earned_bonus)
    profile.save(update_fields=['bonus'])


def _reapply_uncancelled_order(order):
    """Re-apply stock, seller counts, and bonus changes if an admin re-opens a cancelled order."""
    items = list(order.items.select_related('product', 'seller'))
    seen_sellers = set()
    for it in items:
        if it.product_id:
            prod = Product.objects.select_for_update().filter(id=it.product_id).first()
            if prod:
                prod.stock = max(0, prod.stock - it.qty)
                prod.save(update_fields=['stock'])
        if it.seller_id and it.seller_id not in seen_sellers:
            seen_sellers.add(it.seller_id)
            Seller.objects.filter(id=it.seller_id).update(orders=F('orders') + 1)
    profile = _get_or_create_profile(order.user)
    profile.bonus = max(0, profile.bonus - order.bonus_used + order.earned_bonus)
    profile.save(update_fields=['bonus'])


def _notify_telegram(text):
    notify_admin(text)


def _resolve_variant_price(product, variant_label):
    base = int(product.price or 0)
    if not variant_label or not isinstance(product.variants, list):
        return base
    for v in product.variants:
        if isinstance(v, dict) and str(v.get('label', '')).strip() == variant_label:
            delta = _safe_int(v.get('priceDelta'), 0) or 0
            return max(1, base + delta)
    return base


@api_view(['GET'])
def sitemap_xml_view(request):
    base = 'https://birklik.uz'
    urls = [
        (f'{base}/', 'daily', '1.0'),
        (f'{base}/catalog', 'daily', '0.9'),
        (f'{base}/compare', 'weekly', '0.5'),
        (f'{base}/wishlist', 'weekly', '0.5'),
    ]
    for pid in Product.objects.values_list('id', flat=True):
        urls.append((f'{base}/product/{xml_escape(str(pid))}', 'daily', '0.8'))
    for sid in Seller.objects.values_list('id', flat=True):
        urls.append((f'{base}/seller/{xml_escape(str(sid))}', 'weekly', '0.6'))

    body = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, freq, prio in urls:
        body.append(f'  <url><loc>{loc}</loc><changefreq>{freq}</changefreq><priority>{prio}</priority></url>')
    body.append('</urlset>')
    return HttpResponse('\n'.join(body), content_type='application/xml; charset=utf-8')


@api_view(['POST'])
@throttle_classes([AlertRateThrottle])
def product_alert_view(request, prod_id):
    product = Product.objects.filter(id=prod_id).first()
    if not product:
        return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
    contact = str(request.data.get('contact') or '').strip()[:120]
    if not contact and request.user.is_authenticated:
        contact = request.user.email
    if not contact:
        return Response({'ok': False, 'error': 'Укажите email или телефон'}, status=400)
    kind = 'price' if request.data.get('kind') == 'price' else 'stock'
    if request.user.is_authenticated:
        profile = _get_or_create_profile(request.user)
        notes = list(profile.notifications or [])
        notes.insert(0, {
            'productId': product.id,
            'productName': product.name,
            'kind': kind,
            'contact': contact,
            'date': timezone.now().isoformat(),
        })
        profile.notifications = notes[:30]
        profile.save(update_fields=['notifications'])
    _notify_telegram(
        f'[Birklik Alert] {kind.upper()} for {html_escape(product.name)} ({html_escape(product.id)}) → {html_escape(contact)}'
    )
    return Response({'ok': True, 'message': 'Подписка на уведомление оформлена'})


@api_view(['GET'])
def health_view(request):
    return Response({
        'ok': True,
        'status': 'healthy',
        'backend': 'django',
    })


@api_view(['GET', 'POST'])
def products_view(request):
    if request.method == 'GET':
        qs = Product.objects.all()
        cat = request.GET.get('cat', '').strip()
        subcat = request.GET.get('subcat', '').strip()
        seller_id = request.GET.get('sellerId', '').strip()
        q = request.GET.get('q', '').strip().lower()
        if cat:
            qs = qs.filter(cat=cat)
        if subcat:
            qs = qs.filter(subcat=subcat)
        if seller_id:
            qs = qs.filter(seller_id=seller_id)
        qs = qs.order_by('id')
        items = ProductSerializer(qs, many=True).data
        if q:
            items = [
                p for p in items
                if q in f"{p['name']} {p['cat']} {p['subcat']}".lower()
            ]
        return Response({'ok': True, 'items': items})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)

    data = request.data
    name = str(data.get('name', '')).strip()
    desc = str(data.get('desc', '')).strip()[:240]
    cat = str(data.get('cat', '')).strip()
    subcat = str(data.get('subcat', 'Общее')).strip()[:60] or 'Общее'
    price = _safe_int(data.get('price'), 0)
    raw_old = data.get('oldPrice')
    old_price = _safe_int(raw_old, None)
    if raw_old not in (None, '') and old_price is None:
        return Response({'ok': False, 'error': 'Некорректная старая цена'}, status=400)
    if old_price is not None and old_price <= price:
        old_price = None

    img = str(data.get('img', '')).strip()
    if img and not IMAGE_URL_RE.match(img):
        return Response({'ok': False, 'error': 'Некорректный URL изображения'}, status=400)
    bg = str(data.get('bg', '#F1F5F9')).strip() or '#F1F5F9'
    if not HEX_COLOR_RE.match(bg):
        bg = '#F1F5F9'
    raw_stock = data.get('stock')
    if raw_stock in (None, ''):
        stock = 15
    else:
        stock = _safe_int(raw_stock, None)
    if stock is None or stock < 0:
        return Response({'ok': False, 'error': 'Некорректный остаток'}, status=400)

    if not name or len(name) > 140 or price <= 0 or cat not in VALID_CATEGORIES:
        return Response({'ok': False, 'error': 'Некорректные данные товара'}, status=400)

    prod = Product.objects.create(
        id=_uid('up'),
        seller=seller,
        name=name,
        desc=desc,
        cat=cat,
        subcat=subcat,
        price=price,
        old_price=old_price,
        img=img,
        imgs=[img] if img else [],
        bg=bg,
        stock=min(stock, 100000),
    )
    return Response({'ok': True, 'product': ProductSerializer(prod).data}, status=201)


@api_view(['GET', 'PUT', 'DELETE'])
def product_detail_view(request, prod_id):
    if request.method == 'GET':
        prod = Product.objects.select_related('seller').filter(id=prod_id).first()
        if not prod:
            return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
        reviews = Review.objects.filter(product=prod)
        questions = Question.objects.filter(product=prod)
        return Response({
            'ok': True,
            'product': ProductSerializer(prod).data,
            'seller': SellerSerializer(prod.seller).data,
            'reviews': ReviewSerializer(reviews, many=True).data,
            'questions': QuestionSerializer(questions, many=True).data,
        })

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)
    prod = Product.objects.filter(id=prod_id, seller=seller).first()
    if not prod:
        return Response({'ok': False, 'error': 'Товар не найден'}, status=404)

    if request.method == 'DELETE':
        prod.delete()
        return Response({'ok': True})

    data = request.data
    if 'name' in data:
        name = str(data.get('name', '')).strip()
        if not name or len(name) > 140:
            return Response({'ok': False, 'error': 'Некорректное название товара'}, status=400)
        prod.name = name
    if 'desc' in data:
        prod.desc = str(data.get('desc', '')).strip()[:240]
    if 'cat' in data:
        cat = str(data.get('cat', '')).strip()
        if cat not in VALID_CATEGORIES:
            return Response({'ok': False, 'error': 'Некорректная категория'}, status=400)
        prod.cat = cat
    if 'subcat' in data:
        prod.subcat = str(data.get('subcat', 'Общее')).strip()[:60] or 'Общее'
    if 'price' in data:
        price = _safe_int(data.get('price'), None)
        if price is None or price <= 0:
            return Response({'ok': False, 'error': 'Некорректная цена'}, status=400)
        prod.price = price
    if 'oldPrice' in data:
        raw_old = data.get('oldPrice')
        if raw_old in (None, ''):
            prod.old_price = None
        else:
            old_price = _safe_int(raw_old, None)
            if old_price is None or old_price < 0:
                return Response({'ok': False, 'error': 'Некорректная старая цена'}, status=400)
            prod.old_price = old_price if old_price > prod.price else None
    if 'img' in data:
        img = str(data.get('img', '')).strip()
        if img and not IMAGE_URL_RE.match(img):
            return Response({'ok': False, 'error': 'Некорректный URL изображения'}, status=400)
        if img:
            prod.img = img
            prod.imgs = [img]
    if 'stock' in data:
        stock = _safe_int(data.get('stock'), None)
        if stock is None or stock < 0:
            return Response({'ok': False, 'error': 'Некорректный остаток'}, status=400)
        prod.stock = min(stock, 100000)
    prod.save()
    return Response({'ok': True, 'product': ProductSerializer(prod).data})


@api_view(['GET', 'POST'])
def sellers_view(request):
    if request.method == 'GET':
        return Response({'ok': True, 'items': SellerSerializer(Seller.objects.all(), many=True).data})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Не авторизован'}, status=401)
    if getattr(request.user, 'shop', None):
        return Response({'ok': False, 'error': 'Магазин уже создан'}, status=400)

    name = str(request.data.get('name', '')).strip()[:100]
    desc = str(request.data.get('desc', '')).strip()[:240]
    logo = (str(request.data.get('logo', '')).strip() or name[:2].upper())[:10]
    if not name:
        return Response({'ok': False, 'error': 'Введите название магазина'}, status=400)

    seller = Seller.objects.create(
        id=_uid('us'),
        owner=request.user,
        name=name,
        desc=desc,
        logo=logo,
    )
    return Response({'ok': True, 'seller': SellerSerializer(seller).data, 'user': serialize_user(request.user)}, status=201)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def seller_me_view(request):
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': True, 'seller': None, 'products': [], 'orders': []})
    products = Product.objects.filter(seller=seller).order_by('-created_at')
    orders = (
        Order.objects.filter(items__seller=seller)
        .select_related('user')
        .distinct()
        .prefetch_related('items')
    )
    return Response({
        'ok': True,
        'seller': SellerSerializer(seller).data,
        'products': ProductSerializer(products, many=True).data,
        'orders': OrderSerializer(orders, many=True).data,
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def seller_subscribe_view(request, seller_id):
    with transaction.atomic():
        seller = Seller.objects.select_for_update().filter(id=seller_id).first()
        if not seller:
            return Response({'ok': False, 'error': 'Магазин не найден'}, status=404)
        profile = _get_or_create_profile(request.user)
        subs = list(profile.subscriptions or [])
        if seller_id in subs:
            subs.remove(seller_id)
            seller.subs = max(0, seller.subs - 1)
            subscribed = False
        else:
            subs.append(seller_id)
            seller.subs += 1
            subscribed = True
        profile.subscriptions = subs
        profile.save(update_fields=['subscriptions'])
        seller.save(update_fields=['subs'])
    return Response({'ok': True, 'subscribed': subscribed, 'subscriptions': subs, 'subsCount': seller.subs})


@api_view(['GET'])
def promos_view(request):
    items = PromoSerializer(PromoCode.objects.filter(active=True), many=True).data
    return Response({'ok': True, 'items': items})


@api_view(['POST'])
@throttle_classes([RegisterRateThrottle])
def register_view(request):
    data = request.data
    name = str(data.get('name', '')).strip()[:80]
    surname = str(data.get('surname', '')).strip()[:80]
    phone = _normalize_phone(data.get('phone', ''))
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))

    if not name or not surname:
        return Response({'ok': False, 'error': 'Введите имя и фамилию'}, status=400)
    if not PHONE_RE.match(phone):
        return Response({'ok': False, 'error': 'Телефон должен быть в формате +998901234567'}, status=400)
    if not EMAIL_RE.match(email):
        return Response({'ok': False, 'error': 'Некорректный формат Email'}, status=400)
    if len(password) < 8 or not re.search(r'\d', password):
        return Response({'ok': False, 'error': 'Пароль: минимум 8 символов и хотя бы одна цифра'}, status=400)
    if UserProfile.objects.filter(phone=phone).exists():
        return Response({'ok': False, 'error': 'Телефон уже зарегистрирован'}, status=409)
    if User.objects.filter(email=email).exists():
        return Response({'ok': False, 'error': 'Email уже зарегистрирован'}, status=409)

    with transaction.atomic():
        user = User.objects.create_user(username=phone, email=email, password=password, first_name=name)
        UserProfile.objects.create(user=user, phone=phone, surname=surname)
        token, _ = Token.objects.get_or_create(user=user)
    return Response({'ok': True, 'token': token.key, 'user': serialize_user(user)}, status=201)


@api_view(['POST'])
@throttle_classes([AuthRateThrottle])
def login_view(request):
    login_val = str(request.data.get('login', '')).strip()
    password = str(request.data.get('password', ''))
    if not login_val or not password:
        return Response({'ok': False, 'error': 'Введите логин и пароль'}, status=400)

    user = User.objects.filter(email__iexact=login_val).first()
    if not user:
        normalized_phone = _normalize_phone(login_val)
        prof = UserProfile.objects.filter(phone=normalized_phone).select_related('user').first()
        user = prof.user if prof else User.objects.filter(username=login_val).first()

    if not user or not user.check_password(password):
        return Response({'ok': False, 'error': 'Неверный логин или пароль'}, status=401)

    token, _ = Token.objects.get_or_create(user=user)
    return Response({'ok': True, 'token': token.key, 'user': serialize_user(user)})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    return Response({'ok': True, 'user': serialize_user(request.user)})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def profile_update_view(request):
    user = request.user
    profile = _get_or_create_profile(user)
    data = request.data

    if 'name' in data:
        name = str(data.get('name', '')).strip()[:80]
        if not name:
            return Response({'ok': False, 'error': 'Имя не может быть пустым'}, status=400)
        user.first_name = name

    if 'email' in data:
        new_email = str(data.get('email', '')).strip().lower()
        is_current_synthetic = str(user.email or '').lower().endswith('@telegram.birklik.uz') or str(user.email or '').lower().startswith('tg_')
        if new_email == '' and is_current_synthetic:
            pass
        else:
            if not EMAIL_RE.match(new_email):
                return Response({'ok': False, 'error': 'Некорректный формат Email'}, status=400)
            if User.objects.filter(email=new_email).exclude(id=user.id).exists():
                return Response({'ok': False, 'error': 'Email уже используется'}, status=409)
            user.email = new_email

    if 'phone' in data:
        raw_phone = str(data.get('phone', '')).strip()
        cur_p = str(profile.phone or '').lower()
        is_current_synthetic_phone = cur_p.startswith('tg_') or cur_p.startswith('g_')
        if raw_phone == '' and is_current_synthetic_phone:
            pass
        else:
            new_phone = _normalize_phone(raw_phone)
            if not PHONE_RE.match(new_phone):
                return Response({'ok': False, 'error': 'Телефон должен быть в формате +998901234567'}, status=400)
            if UserProfile.objects.filter(phone=new_phone).exclude(user=user).exists():
                return Response({'ok': False, 'error': 'Телефон уже используется'}, status=409)
            profile.phone = new_phone

    if 'surname' in data:
        profile.surname = str(data.get('surname', '')).strip()[:80]
    if 'gender' in data:
        gender = str(data.get('gender', '')).strip()
        if gender not in ('', 'male', 'female'):
            return Response({'ok': False, 'error': 'Некорректное значение пола'}, status=400)
        profile.gender = gender
    if 'birthdate' in data:
        bd = str(data.get('birthdate', '')).strip()[:20]
        if bd and not re.match(r'^\d{4}-\d{2}-\d{2}$', bd):
            return Response({'ok': False, 'error': 'Дата рождения должна быть в формате ГГГГ-ММ-ДД'}, status=400)
        profile.birthdate = bd
    if 'addresses' in data:
        if not isinstance(data['addresses'], list):
            return Response({'ok': False, 'error': 'Некорректный список адресов'}, status=400)
        profile.addresses = [str(a).strip()[:200] for a in data['addresses'][:10] if str(a).strip()]

    user.save()
    profile.save()
    return Response({'ok': True, 'user': serialize_user(user)})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@throttle_classes([AuthRateThrottle])
def password_change_view(request):
    cur = str(request.data.get('currentPassword', ''))
    nw = str(request.data.get('newPassword', ''))
    if not request.user.check_password(cur):
        return Response({'ok': False, 'error': 'Текущий пароль неверный'}, status=400)
    if len(nw) < 8 or not re.search(r'\d', nw):
        return Response({'ok': False, 'error': 'Минимум 8 символов и цифра'}, status=400)
    request.user.set_password(nw)
    request.user.save()
    Token.objects.filter(user=request.user).delete()
    new_tok = Token.objects.create(user=request.user)
    return Response({'ok': True, 'token': new_tok.key})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    Token.objects.filter(user=request.user).delete()
    return Response({'ok': True})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def user_wishlist_view(request):
    raw_items = request.data.get('items', [])
    if not isinstance(raw_items, list):
        return Response({'ok': False, 'error': 'Ожидается список ID товаров'}, status=400)
    profile = _get_or_create_profile(request.user)
    ids = list(dict.fromkeys(str(x) for x in raw_items[:200]))
    valid = set(Product.objects.filter(id__in=ids).values_list('id', flat=True))
    profile.wishlist = [x for x in ids if x in valid]
    profile.save(update_fields=['wishlist'])
    return Response({'ok': True, 'wishlist': profile.wishlist})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def user_cart_view(request):
    raw_items = request.data.get('items', [])
    if not isinstance(raw_items, list):
        return Response({'ok': False, 'error': 'Ожидается список товаров'}, status=400)
    profile = _get_or_create_profile(request.user)
    parsed = []
    for item in raw_items[:100]:
        if not isinstance(item, dict):
            continue
        pid = str(item.get('id', '')).strip()
        qty = _safe_int(item.get('qty'), 1)
        if pid and qty is not None:
            parsed.append((pid, max(1, min(99, qty)), str(item.get('variant', '')).strip()[:120]))
    valid = set(Product.objects.filter(id__in=[p[0] for p in parsed]).values_list('id', flat=True))
    cleaned = [{'id': pid, 'qty': qty, 'variant': var} for pid, qty, var in parsed if pid in valid]
    profile.cart = cleaned
    profile.save(update_fields=['cart'])
    return Response({'ok': True, 'cart': cleaned})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def user_state_view(request):
    profile = _get_or_create_profile(request.user)
    data = request.data
    if 'recent' in data and isinstance(data['recent'], list):
        ids = list(dict.fromkeys(str(x) for x in data['recent'][:12]))
        valid = set(Product.objects.filter(id__in=ids).values_list('id', flat=True))
        profile.recent = [x for x in ids if x in valid]
    if 'compare' in data and isinstance(data['compare'], list):
        ids = list(dict.fromkeys(str(x) for x in data['compare'][:4]))
        valid = set(Product.objects.filter(id__in=ids).values_list('id', flat=True))
        profile.compare = [x for x in ids if x in valid]
    if 'city' in data and str(data['city']).strip():
        profile.city = str(data['city']).strip()[:60]
    profile.save()
    return Response({'ok': True, 'user': serialize_user(request.user)})


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def orders_view(request):
    if request.method == 'GET':
        qs = Order.objects.filter(user=request.user).select_related('user').prefetch_related('items')
        return Response({'ok': True, 'items': OrderSerializer(qs, many=True).data})

    req_items = request.data.get('items')
    if not isinstance(req_items, list) or not req_items:
        return Response({'ok': False, 'error': 'Корзина пуста'}, status=400)
    if len(req_items) > 50:
        return Response({'ok': False, 'error': 'Слишком много позиций в одном заказе (макс. 50)'}, status=400)

    promo_code = str(request.data.get('promoCode') or '').strip().upper() or None
    delivery_type = 'courier' if request.data.get('deliveryType') == 'courier' else 'pvz'
    city = str(request.data.get('city') or 'Ташкент').strip()[:60] or 'Ташкент'
    pickup_point = str(request.data.get('pickupPoint') or f'{city} — ПВЗ').strip()[:180]
    payment_method = str(request.data.get('paymentMethod') or 'card').strip()
    if payment_method not in VALID_PAYMENT_METHODS:
        payment_method = 'card'
    use_bonus = bool(request.data.get('useBonus'))

    with transaction.atomic():
        profile = UserProfile.objects.select_for_update().get_or_create(
            user=request.user, defaults={'phone': request.user.username}
        )[0]
        subtotal = 0
        resolved = []
        seller_ids = set()
        pending_qty = {}

        for ri in req_items:
            if not isinstance(ri, dict):
                transaction.set_rollback(True)
                return Response({'ok': False, 'error': 'Некорректная позиция заказа'}, status=400)
            qty = _safe_int(ri.get('qty'), None)
            if qty is None or qty < 1 or qty > 99:
                transaction.set_rollback(True)
                return Response({'ok': False, 'error': 'Некорректное количество товара'}, status=400)
            p = Product.objects.select_for_update().select_related('seller').filter(id=str(ri.get('id', ''))).first()
            if not p:
                transaction.set_rollback(True)
                return Response({'ok': False, 'error': 'Один из товаров не найден'}, status=400)
            already_reserved = pending_qty.get(p.id, 0)
            if p.stock < already_reserved + qty:
                transaction.set_rollback(True)
                return Response(
                    {'ok': False, 'error': f'Недостаточно на складе: {p.name} (доступно {p.stock} шт.)'},
                    status=400,
                )
            pending_qty[p.id] = already_reserved + qty
            variant_label = str(ri.get('variant') or '').strip()[:120]
            unit_price = _resolve_variant_price(p, variant_label)
            subtotal += unit_price * qty
            resolved.append((p, qty, variant_label, unit_price))

        discount = 0
        applied_promo = None
        if promo_code:
            pr = PromoCode.objects.filter(code=promo_code, active=True).first()
            if not pr:
                transaction.set_rollback(True)
                return Response({'ok': False, 'error': f'Промокод {promo_code} не найден или неактивен'}, status=400)
            if subtotal < pr.min_order:
                transaction.set_rollback(True)
                return Response(
                    {'ok': False, 'error': f'Минимальная сумма для {pr.code}: {pr.min_order} сум'},
                    status=400,
                )
            if pr.new_only and (timezone.now() - request.user.date_joined).days >= 30:
                transaction.set_rollback(True)
                return Response({'ok': False, 'error': f'Промокод {pr.code} только для новых аккаунтов'}, status=400)
            discount = round(subtotal * pr.value / 100) if pr.promo_type == 'percent' else min(subtotal, pr.value)
            applied_promo = pr.code

        # Commit stock deductions and seller order increments only after all validation succeeds
        for p, qty, _, _ in resolved:
            p.stock -= qty
            p.save(update_fields=['stock'])
            seller_ids.add(p.seller_id)

        if seller_ids:
            Seller.objects.filter(id__in=seller_ids).update(orders=F('orders') + 1)

        delivery_fee = 25000 if (delivery_type == 'courier' and subtotal < 500000) else 0
        after_promo = max(0, subtotal - discount)
        bonus_used = (
            min(profile.bonus, round(after_promo * 0.5))
            if (use_bonus and profile.bonus > 0 and after_promo > 0)
            else 0
        )
        total = max(0, after_promo - bonus_used + delivery_fee)
        earned_bonus = round(total * 0.02)
        profile.bonus = max(0, profile.bonus - bonus_used + earned_bonus)
        profile.save(update_fields=['bonus'])

        code_num = random.randint(100000, 999999)
        pickup_code = f"{str(code_num)[:3]}-{str(code_num)[3:]}"
        oid = f"ZQ-{int(time.time()):X}-{uuid.uuid4().hex[:4].upper()}"
        order = Order.objects.create(
            id=oid,
            pickup_code=pickup_code,
            user=request.user,
            status='processing',
            subtotal=subtotal,
            discount=discount,
            bonus_used=bonus_used,
            earned_bonus=earned_bonus,
            delivery_fee=delivery_fee,
            delivery_type=delivery_type,
            city=city,
            pickup_point=pickup_point,
            payment_method=payment_method,
            payment_status='cash_on_delivery' if payment_method == 'cash' else 'pending',
            total=total,
            promo_code=applied_promo,
        )
        OrderItem.objects.bulk_create([
            OrderItem(order=order, product=p, seller=p.seller, name=p.name, price=unit_price, qty=qty, variant=var)
            for p, qty, var, unit_price in resolved
        ])

    order_btn = {'inline_keyboard': [[
        {'text': '📦 Buyurtmalarim', 'url': 'https://birklik.uz/profile?tab=orders'},
        {'text': '🛍 Birklik.uz', 'url': 'https://birklik.uz/'},
    ]]}
    first_photo = resolve_public_image_url(resolved[0][0].img) if resolved else ''
    items_summary = '\n'.join(
        f'  • {html_escape(p.name[:34])} × {qty}' + (f' ({html_escape(var)})' if var else '')
        for p, qty, var, _ in resolved[:4]
    )
    if len(resolved) > 4:
        items_summary += f'\n  … +{len(resolved) - 4} ta mahsulot'
    safe_buyer = html_escape(request.user.first_name or request.user.username)
    safe_city = html_escape(order.city)
    safe_pvz = html_escape(order.pickup_point)
    notify_admin(
        f'🛍 <b>Yangi buyurtma #{html_escape(order.id)}</b>\n'
        f'━━━━━━━━━━━━━━━━\n'
        f'👤 Xaridor: {safe_buyer}\n'
        f'{items_summary}\n\n'
        f'💰 Summa: <b>{format_sum(order.total)}</b>\n'
        f'📍 {safe_city} — {safe_pvz}\n'
        f'🔑 PVZ kodi: <code>{html_escape(order.pickup_code)}</code>',
        reply_markup=order_btn,
        photo_url=first_photo or None,
    )
    notify_user(
        request.user,
        f'🛍 <b>Buyurtmangiz qabul qilindi!</b>\n'
        f'━━━━━━━━━━━━━━━━\n'
        f'🧾 Raqam: <b>#{html_escape(order.id)}</b>\n'
        f'{items_summary}\n\n'
        f'{STATUS_PROGRESS["processing"]}\n'
        f'💰 Summa: <b>{format_sum(order.total)}</b>\n'
        f'📍 {safe_city} — {safe_pvz}\n'
        f'🔑 Olish kodi: <code>{html_escape(order.pickup_code)}</code>',
        reply_markup=order_btn,
        photo_url=first_photo or None,
    )
    return Response({'ok': True, 'order': OrderSerializer(order).data, 'bonus': profile.bonus}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def order_pay_view(request, order_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().select_related('user').filter(id=order_id, user=request.user).first()
        if not order:
            return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
        if order.status == 'cancelled':
            return Response({'ok': False, 'error': 'Нельзя оплатить отменённый заказ'}, status=400)
        if order.payment_status == 'paid':
            return Response({'ok': False, 'error': 'Заказ уже оплачен'}, status=400)
        provider = str(request.data.get('provider') or 'payme').lower()
        if provider not in ('payme', 'click', 'uzum', 'card'):
            provider = 'payme'
        order.payment_status = 'paid'
        order.save(update_fields=['payment_status'])
    order_btn = {'inline_keyboard': [[{'text': '📦 Buyurtmalarim', 'url': 'https://birklik.uz/profile?tab=orders'}]]}
    notify_admin(
        f'✅ <b>To‘lov tasdiqlandi!</b>\n'
        f'Buyurtma: <b>#{order.id}</b>\n'
        f'Usul: <b>{provider.upper()}</b>\n'
        f'Summa: <b>{format_sum(order.total)}</b>',
        reply_markup=order_btn,
    )
    notify_user(
        request.user,
        f'✅ <b>To‘lov qabul qilindi!</b>\n'
        f'Buyurtma: <b>#{order.id}</b> ({provider.upper()})\n'
        f'Summa: <b>{format_sum(order.total)}</b>\n'
        f'🔑 Olish kodi: <code>{order.pickup_code}</code>',
        reply_markup=order_btn,
    )
    return Response({'ok': True, 'order': OrderSerializer(order).data, 'provider': provider})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def order_cancel_view(request, order_id):
    with transaction.atomic():
        order = Order.objects.select_for_update().select_related('user').filter(id=order_id, user=request.user).first()
        if not order:
            return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
        if order.status != 'processing':
            return Response({'ok': False, 'error': 'Можно отменить только заказ в обработке'}, status=400)
        order.status = 'cancelled'
        order.save(update_fields=['status'])
        _restore_cancelled_order(order)
        profile = _get_or_create_profile(request.user)
    return Response({'ok': True, 'order': OrderSerializer(order).data, 'bonus': profile.bonus})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def seller_orders_view(request):
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)
    orders = (
        Order.objects.filter(items__seller=seller)
        .select_related('user')
        .distinct()
        .prefetch_related('items')
    )
    return Response({'ok': True, 'items': OrderSerializer(orders, many=True).data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def seller_order_status_view(request, order_id):
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)
    st = str(request.data.get('status', ''))
    if st not in ('processing', 'shipping', 'delivered'):
        return Response({'ok': False, 'error': 'Некорректный статус'}, status=400)
    with transaction.atomic():
        order = Order.objects.select_for_update().select_related('user').filter(id=order_id, items__seller=seller).distinct().first()
        if not order:
            return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
        if order.status == 'cancelled':
            return Response({'ok': False, 'error': 'Нельзя изменить статус отменённого заказа'}, status=400)
        order.status = st
        order.save(update_fields=['status'])
    order_btn = {'inline_keyboard': [[{'text': '📦 Buyurtmalarim', 'url': 'https://birklik.uz/profile?tab=orders'}]]}
    st_label = STATUS_LABELS.get(st, st)
    st_prog = STATUS_PROGRESS.get(st, '')
    notify_admin(f'📦 Buyurtma <b>#{order.id}</b>\nHolat: {st_label}\n{st_prog}', reply_markup=order_btn)
    notify_user(
        order.user,
        f'📦 <b>Buyurtma #{order.id} yangilandi!</b>\n'
        f'Holat: {st_label}\n'
        f'{st_prog}\n'
        f'🔑 PVZ kodi: <code>{order.pickup_code}</code>',
        reply_markup=order_btn,
    )
    return Response({'ok': True, 'order': OrderSerializer(order).data})


@api_view(['GET', 'POST'])
@throttle_classes([UgcRateThrottle])
def reviews_view(request):
    if request.method == 'GET':
        pid = request.GET.get('productId', '').strip()
        if not pid:
            return Response({'ok': False, 'error': 'Укажите productId'}, status=400)
        qs = Review.objects.filter(product_id=pid)
        return Response({'ok': True, 'items': ReviewSerializer(qs, many=True).data})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    pid = str(request.data.get('productId', '')).strip()
    text = str(request.data.get('text', '')).strip()
    stars = _safe_int(request.data.get('stars'), None)
    if stars is None:
        stars = _safe_int(request.data.get('rating'), 5)
    if stars is None or stars < 1 or stars > 5:
        return Response({'ok': False, 'error': 'Оценка должна быть от 1 до 5'}, status=400)
    if not text or len(text) > 1500:
        return Response({'ok': False, 'error': 'Текст отзыва обязателен (до 1500 символов)'}, status=400)

    with transaction.atomic():
        prod = Product.objects.select_for_update().filter(id=pid).first()
        if not prod:
            return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
        rev = Review.objects.create(
            product=prod,
            user=request.user,
            author=request.user.first_name or request.user.username,
            stars=stars,
            text=text,
        )
        old_count = prod.reviews_count or 0
        new_count = old_count + 1
        prod.rating = round(((prod.rating or 5.0) * old_count + stars) / new_count, 1)
        prod.reviews_count = new_count
        prod.save(update_fields=['rating', 'reviews_count'])

    return Response({
        'ok': True,
        'review': ReviewSerializer(rev).data,
        'productRating': prod.rating,
        'productReviewsCount': prod.reviews_count,
    }, status=201)


@api_view(['GET', 'POST'])
@throttle_classes([UgcRateThrottle])
def questions_view(request):
    if request.method == 'GET':
        pid = request.GET.get('productId', '').strip()
        if not pid:
            return Response({'ok': False, 'error': 'Укажите productId'}, status=400)
        qs = Question.objects.filter(product_id=pid)
        return Response({'ok': True, 'items': QuestionSerializer(qs, many=True).data})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    pid = str(request.data.get('productId', '')).strip()
    text = str(request.data.get('text', '')).strip()
    if not text or len(text) > 1000:
        return Response({'ok': False, 'error': 'Введите вопрос (до 1000 символов)'}, status=400)
    prod = Product.objects.filter(id=pid).first()
    if not prod:
        return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
    q = Question.objects.create(
        product=prod, user=request.user, author=request.user.first_name or request.user.username, text=text
    )
    return Response({'ok': True, 'question': QuestionSerializer(q).data}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def question_answer_view(request, q_id):
    q = Question.objects.select_related('product').filter(id=q_id).first()
    if not q:
        return Response({'ok': False, 'error': 'Вопрос не найден'}, status=404)
    seller = getattr(request.user, 'shop', None)
    is_owner = bool(seller and seller.id == q.product.seller_id)
    if not (is_owner or _is_admin_user(request.user)):
        return Response({'ok': False, 'error': 'Отвечать может только продавец товара или администратор'}, status=403)
    text = str(request.data.get('text', '')).strip()
    if not text or len(text) > 1500:
        return Response({'ok': False, 'error': 'Введите ответ (до 1500 символов)'}, status=400)
    q.answer_author = seller.name if is_owner else (request.user.first_name or 'Администрация')
    q.answer_text = text
    q.answer_date = timezone.now().strftime('%d.%m.%Y')
    q.save()
    return Response({'ok': True, 'question': QuestionSerializer(q).data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@throttle_classes([UploadRateThrottle])
def upload_view(request):
    data_url = str(request.data.get('dataUrl', ''))
    m = re.match(r'^data:image/(png|jpeg|jpg|webp);base64,(.+)$', data_url, re.DOTALL)
    if not m:
        return Response({'ok': False, 'error': 'Поддерживаются только PNG, JPG и WEBP'}, status=400)
    ext = 'jpg' if m.group(1) == 'jpeg' else m.group(1)
    fmt = {'jpg': 'JPEG', 'png': 'PNG', 'webp': 'WEBP'}[ext]
    try:
        raw = base64.b64decode(m.group(2), validate=True)
    except (binascii.Error, ValueError):
        return Response({'ok': False, 'error': 'Некорректные данные изображения'}, status=400)
    if len(raw) > 1572864:
        return Response({'ok': False, 'error': 'Файл слишком большой (макс 1.5 МБ)'}, status=400)

    Image.MAX_IMAGE_PIXELS = 16_000_000
    try:
        with Image.open(io.BytesIO(raw)) as img:
            w, h = img.size
            if w <= 0 or h <= 0 or w > 4096 or h > 4096:
                return Response({'ok': False, 'error': 'Недопустимые размеры изображения (макс 4096×4096)'}, status=400)
            img.load()
            clean_mode = 'RGB' if fmt == 'JPEG' else ('RGBA' if img.mode in ('RGBA', 'LA', 'P') else 'RGB')
            clean_img = img.convert(clean_mode)
            out_buf = io.BytesIO()
            save_kwargs = {'optimize': True}
            if fmt in ('JPEG', 'WEBP'):
                save_kwargs['quality'] = 88
            clean_img.save(out_buf, format=fmt, **save_kwargs)
            clean_bytes = out_buf.getvalue()
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError):
        return Response({'ok': False, 'error': 'Файл повреждён или не является изображением'}, status=400)

    media_dir = Path(settings.MEDIA_ROOT) / 'uploads'
    media_dir.mkdir(parents=True, exist_ok=True)
    fname = f"img-{uuid.uuid4().hex[:12]}.{ext}"
    (media_dir / fname).write_bytes(clean_bytes)
    return Response({'ok': True, 'url': f'/media/uploads/{fname}'}, status=201)


@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_overview_view(request):
    users_qs = User.objects.all().select_related('profile', 'shop').order_by('-date_joined')
    users = [serialize_user(u) for u in users_qs]
    orders = list(Order.objects.all().select_related('user').prefetch_related('items'))
    total_rev = sum(o.total for o in orders if o.status != 'cancelled')
    active_orders = sum(1 for o in orders if o.status in ('processing', 'shipping'))
    return Response({
        'ok': True,
        'stats': {
            'usersCount': len(users),
            'sellersCount': Seller.objects.count(),
            'productsCount': Product.objects.count(),
            'ordersCount': len(orders),
            'activeOrders': active_orders,
            'totalRevenue': total_rev,
        },
        'users': users,
        'sellers': SellerSerializer(Seller.objects.all(), many=True).data,
        'products': ProductSerializer(Product.objects.all().order_by('id'), many=True).data,
        'orders': OrderSerializer(orders, many=True).data,
        'promos': PromoSerializer(PromoCode.objects.all(), many=True).data,
    })


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_promos_view(request):
    code = str(request.data.get('code', '')).strip().upper()
    raw_type = str(request.data.get('type', 'percent')).strip()
    ptype = 'fixed' if raw_type == 'fixed' else 'percent'
    val = _safe_int(request.data.get('value'), None)
    if val is None:
        val = _safe_int(request.data.get('val'), 0)
    min_ord = _safe_int(request.data.get('minOrder'), None)
    if min_ord is None:
        min_ord = _safe_int(request.data.get('minSum'), 0)
    new_only = bool(request.data.get('newOnly', False))

    if not re.match(r'^[A-Z0-9_-]{3,24}$', code) or val is None or val <= 0:
        return Response({'ok': False, 'error': 'Некорректный промокод или значение'}, status=400)
    if ptype == 'percent' and val > 100:
        return Response({'ok': False, 'error': 'Процентная скидка не может превышать 100%'}, status=400)
    if min_ord is None or min_ord < 0:
        return Response({'ok': False, 'error': 'Некорректная минимальная сумма'}, status=400)

    desc = str(request.data.get('desc', '')).strip()[:200] or (
        f"Скидка {val}%" if ptype == 'percent' else f"Скидка {val} сум"
    )
    PromoCode.objects.update_or_create(
        code=code,
        defaults={'promo_type': ptype, 'value': val, 'min_order': min_ord, 'new_only': new_only, 'active': True, 'desc': desc},
    )
    return Response({'ok': True, 'promos': PromoSerializer(PromoCode.objects.all(), many=True).data}, status=201)


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def admin_promo_delete_view(request, code):
    deleted, _ = PromoCode.objects.filter(code=code.upper()).delete()
    if not deleted:
        return Response({'ok': False, 'error': 'Промокод не найден'}, status=404)
    return Response({'ok': True, 'promos': PromoSerializer(PromoCode.objects.all(), many=True).data})


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_product_badge_view(request, prod_id):
    prod = Product.objects.filter(id=prod_id).first()
    if not prod:
        return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
    badge = request.data.get('badge') or None
    if badge and badge not in VALID_BADGES:
        return Response({'ok': False, 'error': 'Недопустимый бейдж'}, status=400)
    prod.badge = badge
    prod.save(update_fields=['badge'])
    return Response({'ok': True, 'product': ProductSerializer(prod).data})


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def admin_product_delete_view(request, prod_id):
    deleted, _ = Product.objects.filter(id=prod_id).delete()
    if not deleted:
        return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
    return Response({'ok': True})


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_order_status_view(request, order_id):
    st = str(request.data.get('status', ''))
    if st not in ('processing', 'shipping', 'delivered', 'cancelled'):
        return Response({'ok': False, 'error': 'Некорректный статус'}, status=400)
    with transaction.atomic():
        order = Order.objects.select_for_update().select_related('user').filter(id=order_id).first()
        if not order:
            return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
        prev_status = order.status
        if prev_status != st:
            order.status = st
            order.save(update_fields=['status'])
            if prev_status != 'cancelled' and st == 'cancelled':
                _restore_cancelled_order(order)
            elif prev_status == 'cancelled' and st != 'cancelled':
                _reapply_uncancelled_order(order)
            order_btn = {'inline_keyboard': [[{'text': '📦 Buyurtmalarim', 'url': 'https://birklik.uz/profile?tab=orders'}]]}
            st_label = STATUS_LABELS.get(st, st)
            st_prog = STATUS_PROGRESS.get(st, '')
            notify_admin(f'📦 Buyurtma <b>#{order.id}</b> (admin)\nHolat: {st_label}\n{st_prog}', reply_markup=order_btn)
            notify_user(
                order.user,
                f'📦 <b>Buyurtma #{order.id} yangilandi!</b>\n'
                f'Holat: {st_label}\n'
                f'{st_prog}\n'
                f'🔑 PVZ kodi: <code>{order.pickup_code}</code>',
                reply_markup=order_btn,
            )
    return Response({'ok': True, 'order': OrderSerializer(order).data})


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_user_role_view(request, user_id):
    if str(request.user.id) == str(user_id):
        return Response({'ok': False, 'error': 'Нельзя изменить свою роль'}, status=400)
    target = User.objects.filter(id=user_id).first()
    if not target:
        return Response({'ok': False, 'error': 'Пользователь не найден'}, status=404)
    new_role = 'admin' if request.data.get('role') == 'admin' else 'user'
    if target.is_staff and new_role != 'admin':
        return Response({'ok': False, 'error': 'Нельзя снять права у суперпользователя Django'}, status=400)
    prof = _get_or_create_profile(target)
    prof.role = new_role
    prof.save(update_fields=['role'])
    return Response({'ok': True, 'user': serialize_user(target)})
