import base64
import random
import re
import time
import uuid
from pathlib import Path

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Order, OrderItem, Product, PromoCode, Question, Review, Seller, UserProfile
from .permissions import IsAdminRole
from .serializers import (
    OrderSerializer,
    ProductSerializer,
    PromoSerializer,
    QuestionSerializer,
    ReviewSerializer,
    SellerSerializer,
    serialize_user,
)


def _uid(prefix):
    return f"{prefix}-{int(time.time() * 1000)}{uuid.uuid4().hex[:6]}"


@api_view(['GET'])
def health_view(request):
    return Response({
        'ok': True,
        'backend': 'django',
        'users': User.objects.count(),
        'products': Product.objects.count(),
        'orders': Order.objects.count(),
    })


@api_view(['GET', 'POST'])
def products_view(request):
    if request.method == 'GET':
        items = ProductSerializer(Product.objects.all().order_by('id'), many=True).data
        return Response({'ok': True, 'items': items})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)

    data = request.data
    name = str(data.get('name', '')).strip()
    cat = str(data.get('cat', '')).strip()
    subcat = str(data.get('subcat', 'Общее')).strip() or 'Общее'
    try:
        price = int(data.get('price') or 0)
    except (TypeError, ValueError):
        price = 0
    old_price = data.get('oldPrice')
    old_price = int(old_price) if old_price else None
    img = str(data.get('img', '')).strip()
    if img and not re.match(r'^(https?://|/media/)', img):
        img = ''
    bg = str(data.get('bg', '#F1F5F9')).strip() or '#F1F5F9'
    stock = max(0, int(data.get('stock', 15)))

    if not name or len(name) > 140 or price <= 0 or cat not in ('Электроника', 'Одежда', 'Красота', 'Дом', 'Спорт'):
        return Response({'ok': False, 'error': 'Некорректные данные товара'}, status=400)

    prod = Product.objects.create(
        id=_uid('up'),
        seller=seller,
        name=name,
        cat=cat,
        subcat=subcat,
        price=price,
        old_price=old_price,
        img=img,
        imgs=[img] if img else [],
        bg=bg,
        stock=stock,
    )
    return Response({'ok': True, 'product': ProductSerializer(prod).data}, status=201)


@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def product_detail_view(request, prod_id):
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
    name = str(data.get('name', '')).strip()
    if name and len(name) <= 140:
        prod.name = name
    try:
        price = int(data.get('price') or 0)
        if price > 0:
            prod.price = price
    except (TypeError, ValueError):
        pass
    old_price = data.get('oldPrice')
    prod.old_price = int(old_price) if old_price else None
    img = str(data.get('img', '')).strip()
    if img and re.match(r'^(https?://|/media/)', img):
        prod.img = img
        prod.imgs = [img]
    if 'stock' in data:
        prod.stock = max(0, int(data.get('stock', prod.stock)))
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

    name = str(request.data.get('name', '')).strip()
    desc = str(request.data.get('desc', '')).strip()
    logo = str(request.data.get('logo', '')).strip() or name[:2].upper()
    if not name:
        return Response({'ok': False, 'error': 'Введите название магазина'}, status=400)

    seller = Seller.objects.create(
        id=_uid('us'),
        owner=request.user,
        name=name,
        desc=desc,
        logo=logo[:10],
    )
    return Response({'ok': True, 'seller': SellerSerializer(seller).data, 'user': serialize_user(request.user)}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def seller_subscribe_view(request, seller_id):
    seller = Seller.objects.filter(id=seller_id).first()
    if not seller:
        return Response({'ok': False, 'error': 'Магазин не найден'}, status=404)
    profile, _ = UserProfile.objects.get_or_create(user=request.user, defaults={'phone': request.user.username})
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
    profile.save()
    seller.save()
    return Response({'ok': True, 'subscribed': subscribed, 'subscriptions': subs, 'subsCount': seller.subs})


@api_view(['GET'])
def promos_view(request):
    items = PromoSerializer(PromoCode.objects.filter(active=True), many=True).data
    return Response({'ok': True, 'items': items})


@api_view(['POST'])
def register_view(request):
    data = request.data
    name = str(data.get('name', '')).strip()
    surname = str(data.get('surname', '')).strip()
    phone = str(data.get('phone', '')).strip()
    email = str(data.get('email', '')).strip().lower()
    password = str(data.get('password', ''))

    if not name or not surname or not re.match(r'^\+998\d{9}$', phone) or not re.match(r'^[^@]+@[^@]+\.[^@]+$', email) or len(password) < 8 or not re.search(r'\d', password):
        return Response({'ok': False, 'error': 'Некорректные данные регистрации'}, status=400)
    if UserProfile.objects.filter(phone=phone).exists():
        return Response({'ok': False, 'error': 'Телефон уже зарегистрирован'}, status=409)
    if User.objects.filter(email=email).exists():
        return Response({'ok': False, 'error': 'Email уже зарегистрирован'}, status=409)

    user = User.objects.create_user(username=phone, email=email, password=password, first_name=name)
    UserProfile.objects.create(user=user, phone=phone, surname=surname)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({'ok': True, 'token': token.key, 'user': serialize_user(user)}, status=201)


@api_view(['POST'])
def login_view(request):
    login_val = str(request.data.get('login', '')).strip()
    password = str(request.data.get('password', ''))

    user = User.objects.filter(email__iexact=login_val).first()
    if not user:
        prof = UserProfile.objects.filter(phone=login_val).select_related('user').first()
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
    profile, _ = UserProfile.objects.get_or_create(user=user, defaults={'phone': user.username})
    data = request.data
    if 'name' in data and str(data['name']).strip():
        user.first_name = str(data['name']).strip()
    if 'email' in data and re.match(r'^[^@]+@[^@]+\.[^@]+$', str(data['email']).strip()):
        new_email = str(data['email']).strip().lower()
        if not User.objects.filter(email=new_email).exclude(id=user.id).exists():
            user.email = new_email
    user.save()

    if 'surname' in data:
        profile.surname = str(data['surname']).strip()
    if 'phone' in data and re.match(r'^\+998\d{9}$', str(data['phone']).strip()):
        new_phone = str(data['phone']).strip()
        if not UserProfile.objects.filter(phone=new_phone).exclude(user=user).exists():
            profile.phone = new_phone
    if 'gender' in data:
        profile.gender = str(data['gender'])
    if 'birthdate' in data:
        profile.birthdate = str(data['birthdate'])
    if 'addresses' in data and isinstance(data['addresses'], list):
        profile.addresses = data['addresses']
    profile.save()
    return Response({'ok': True, 'user': serialize_user(user)})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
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
    profile, _ = UserProfile.objects.get_or_create(user=request.user, defaults={'phone': request.user.username})
    ids = [str(x) for x in (request.data.get('items') or [])]
    valid = list(Product.objects.filter(id__in=ids).values_list('id', flat=True))
    profile.wishlist = [x for x in ids if x in valid]
    profile.save()
    return Response({'ok': True, 'wishlist': profile.wishlist})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def user_cart_view(request):
    profile, _ = UserProfile.objects.get_or_create(user=request.user, defaults={'phone': request.user.username})
    cleaned = []
    for item in (request.data.get('items') or []):
        pid = str(item.get('id', ''))
        qty = max(1, min(99, int(item.get('qty') or 1)))
        if Product.objects.filter(id=pid).exists():
            cleaned.append({'id': pid, 'qty': qty, 'variant': str(item.get('variant', ''))})
    profile.cart = cleaned
    profile.save()
    return Response({'ok': True, 'cart': cleaned})


@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def user_state_view(request):
    profile, _ = UserProfile.objects.get_or_create(user=request.user, defaults={'phone': request.user.username})
    data = request.data
    if 'recent' in data and isinstance(data['recent'], list):
        ids = [str(x) for x in data['recent'][:12]]
        valid = set(Product.objects.filter(id__in=ids).values_list('id', flat=True))
        profile.recent = [x for x in ids if x in valid]
    if 'compare' in data and isinstance(data['compare'], list):
        ids = [str(x) for x in data['compare'][:4]]
        valid = set(Product.objects.filter(id__in=ids).values_list('id', flat=True))
        profile.compare = [x for x in ids if x in valid]
    if 'city' in data and str(data['city']).strip():
        profile.city = str(data['city']).strip()
    profile.save()
    return Response({'ok': True, 'user': serialize_user(request.user)})


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def orders_view(request):
    if request.method == 'GET':
        qs = Order.objects.filter(user=request.user).prefetch_related('items')
        return Response({'ok': True, 'items': OrderSerializer(qs, many=True).data})

    req_items = request.data.get('items') or []
    if not req_items:
        return Response({'ok': False, 'error': 'Корзина пуста'}, status=400)

    profile, _ = UserProfile.objects.get_or_create(user=request.user, defaults={'phone': request.user.username})
    promo_code = str(request.data.get('promoCode') or '').strip().upper() or None
    delivery_type = 'courier' if request.data.get('deliveryType') == 'courier' else 'pvz'
    city = str(request.data.get('city') or 'Ташкент').strip()
    pickup_point = str(request.data.get('pickupPoint') or f'{city} — ПВЗ').strip()
    payment_method = str(request.data.get('paymentMethod') or 'card').strip()
    use_bonus = bool(request.data.get('useBonus'))

    with transaction.atomic():
        subtotal = 0
        resolved = []
        for ri in req_items:
            p = Product.objects.select_for_update().filter(id=ri.get('id')).first()
            if p:
                qty = max(1, min(99, int(ri.get('qty') or 1)))
                subtotal += p.price * qty
                resolved.append((p, qty, str(ri.get('variant') or '').strip()))
                p.stock = max(0, p.stock - qty)
                p.save()
                p.seller.orders += 1
                p.seller.save()

        if not resolved:
            return Response({'ok': False, 'error': 'Товары не найдены'}, status=400)

        discount = 0
        applied_promo = None
        if promo_code:
            pr = PromoCode.objects.filter(code=promo_code, active=True).first()
            if pr and subtotal >= pr.min_order:
                is_new_ok = (not pr.new_only) or ((timezone.now() - request.user.date_joined).days < 30)
                if is_new_ok:
                    discount = round(subtotal * pr.value / 100) if pr.promo_type == 'percent' else min(subtotal, pr.value)
                    applied_promo = pr.code

        delivery_fee = 25000 if (delivery_type == 'courier' and subtotal < 500000) else 0
        after_promo = max(0, subtotal - discount)
        bonus_used = min(profile.bonus, round(after_promo * 0.5)) if (use_bonus and profile.bonus > 0 and after_promo > 0) else 0
        total = max(0, after_promo - bonus_used + delivery_fee)
        earned_bonus = round(total * 0.02)
        profile.bonus = max(0, profile.bonus - bonus_used + earned_bonus)
        profile.save()

        code_num = random.randint(100000, 999999)
        pickup_code = f"{str(code_num)[:3]}-{str(code_num)[3:]}"
        oid = f"BS-{int(time.time()):X}"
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
            total=total,
            promo_code=applied_promo,
        )
        for p, qty, var in resolved:
            OrderItem.objects.create(
                order=order, product=p, seller=p.seller, name=p.name, price=p.price, qty=qty, variant=var
            )

    return Response({'ok': True, 'order': OrderSerializer(order).data, 'bonus': profile.bonus}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def order_cancel_view(request, order_id):
    order = Order.objects.filter(id=order_id, user=request.user).first()
    if not order:
        return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
    if order.status != 'processing':
        return Response({'ok': False, 'error': 'Нельзя отменить этот заказ'}, status=400)
    order.status = 'cancelled'
    order.save()
    return Response({'ok': True, 'order': OrderSerializer(order).data})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def seller_orders_view(request):
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)
    orders = Order.objects.filter(items__seller=seller).distinct().prefetch_related('items')
    return Response({'ok': True, 'items': OrderSerializer(orders, many=True).data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def seller_order_status_view(request, order_id):
    seller = getattr(request.user, 'shop', None)
    if not seller:
        return Response({'ok': False, 'error': 'Требуется аккаунт продавца'}, status=403)
    order = Order.objects.filter(id=order_id, items__seller=seller).distinct().first()
    if not order:
        return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
    st = str(request.data.get('status', ''))
    if st not in ('processing', 'shipping', 'delivered'):
        return Response({'ok': False, 'error': 'Некорректный статус'}, status=400)
    order.status = st
    order.save()
    return Response({'ok': True, 'order': OrderSerializer(order).data})


@api_view(['GET', 'POST'])
def reviews_view(request):
    if request.method == 'GET':
        pid = request.GET.get('productId', '')
        qs = Review.objects.filter(product_id=pid)
        return Response({'ok': True, 'items': ReviewSerializer(qs, many=True).data})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    pid = str(request.data.get('productId', ''))
    text = str(request.data.get('text', '')).strip()
    stars = max(1, min(5, int(request.data.get('stars') or 5)))
    prod = Product.objects.filter(id=pid).first()
    if not prod or not text:
        return Response({'ok': False, 'error': 'Укажите товар и текст отзыва'}, status=400)
    rev = Review.objects.create(
        product=prod, user=request.user, author=request.user.first_name or request.user.username, stars=stars, text=text
    )
    return Response({'ok': True, 'review': ReviewSerializer(rev).data}, status=201)


@api_view(['GET', 'POST'])
def questions_view(request):
    if request.method == 'GET':
        pid = request.GET.get('productId', '')
        qs = Question.objects.filter(product_id=pid)
        return Response({'ok': True, 'items': QuestionSerializer(qs, many=True).data})

    if not request.user.is_authenticated:
        return Response({'ok': False, 'error': 'Требуется авторизация'}, status=401)
    pid = str(request.data.get('productId', ''))
    text = str(request.data.get('text', '')).strip()
    prod = Product.objects.filter(id=pid).first()
    if not prod or not text:
        return Response({'ok': False, 'error': 'Введите вопрос'}, status=400)
    q = Question.objects.create(
        product=prod, user=request.user, author=request.user.first_name or request.user.username, text=text
    )
    return Response({'ok': True, 'question': QuestionSerializer(q).data}, status=201)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def question_answer_view(request, q_id):
    q = Question.objects.filter(id=q_id).first()
    text = str(request.data.get('text', '')).strip()
    if not q or not text:
        return Response({'ok': False, 'error': 'Вопрос не найден или пустой ответ'}, status=400)
    seller = getattr(request.user, 'shop', None)
    q.answer_author = seller.name if seller else (request.user.first_name or 'Продавец')
    q.answer_text = text
    q.answer_date = timezone.now().strftime('%d.%m.%Y')
    q.save()
    return Response({'ok': True, 'question': QuestionSerializer(q).data})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_view(request):
    data_url = str(request.data.get('dataUrl', ''))
    m = re.match(r'^data:image/(png|jpeg|jpg|webp);base64,(.+)$', data_url)
    if not m:
        return Response({'ok': False, 'error': 'Поддерживаются только PNG, JPG и WEBP'}, status=400)
    ext = 'jpg' if m.group(1) == 'jpeg' else m.group(1)
    raw = base64.b64decode(m.group(2))
    if len(raw) > 1572864:
        return Response({'ok': False, 'error': 'Файл слишком большой (макс 1.5 МБ)'}, status=400)
    media_dir = Path(settings.MEDIA_ROOT) / 'uploads'
    media_dir.mkdir(parents=True, exist_ok=True)
    fname = f"img-{uuid.uuid4().hex[:12]}.{ext}"
    (media_dir / fname).write_bytes(raw)
    return Response({'ok': True, 'url': f'/media/uploads/{fname}'}, status=201)


@api_view(['GET'])
@permission_classes([IsAdminRole])
def admin_overview_view(request):
    users = [serialize_user(u) for u in User.objects.all().order_by('-date_joined')]
    orders = Order.objects.all().prefetch_related('items')
    total_rev = sum(o.total for o in orders if o.status != 'cancelled')
    active_orders = orders.filter(status__in=['processing', 'shipping']).count()
    return Response({
        'ok': True,
        'stats': {
            'usersCount': User.objects.count(),
            'sellersCount': Seller.objects.count(),
            'productsCount': Product.objects.count(),
            'ordersCount': orders.count(),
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
    ptype = 'fixed' if request.data.get('type') == 'fixed' else 'percent'
    val = int(request.data.get('value') or 0)
    min_ord = max(0, int(request.data.get('minOrder') or 0))
    if not re.match(r'^[A-Z0-9_-]{3,24}$', code) or val <= 0:
        return Response({'ok': False, 'error': 'Некорректный промокод'}, status=400)
    desc = f"Скидка {val}%" if ptype == 'percent' else f"Скидка {val} сум"
    PromoCode.objects.update_or_create(
        code=code, defaults={'promo_type': ptype, 'value': val, 'min_order': min_ord, 'active': True, 'desc': desc}
    )
    return Response({'ok': True, 'promos': PromoSerializer(PromoCode.objects.all(), many=True).data}, status=201)


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def admin_promo_delete_view(request, code):
    PromoCode.objects.filter(code=code.upper()).delete()
    return Response({'ok': True, 'promos': PromoSerializer(PromoCode.objects.all(), many=True).data})


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_product_badge_view(request, prod_id):
    prod = Product.objects.filter(id=prod_id).first()
    if not prod:
        return Response({'ok': False, 'error': 'Товар не найден'}, status=404)
    prod.badge = request.data.get('badge') or None
    prod.save()
    return Response({'ok': True, 'product': ProductSerializer(prod).data})


@api_view(['DELETE'])
@permission_classes([IsAdminRole])
def admin_product_delete_view(request, prod_id):
    Product.objects.filter(id=prod_id).delete()
    return Response({'ok': True})


@api_view(['POST'])
@permission_classes([IsAdminRole])
def admin_order_status_view(request, order_id):
    order = Order.objects.filter(id=order_id).first()
    if not order:
        return Response({'ok': False, 'error': 'Заказ не найден'}, status=404)
    st = str(request.data.get('status', ''))
    if st not in ('processing', 'shipping', 'delivered', 'cancelled'):
        return Response({'ok': False, 'error': 'Некорректный статус'}, status=400)
    order.status = st
    order.save()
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
    prof, _ = UserProfile.objects.get_or_create(user=target, defaults={'phone': target.username})
    prof.role = new_role
    prof.save()
    return Response({'ok': True, 'user': serialize_user(target)})
