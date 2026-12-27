import hmac
import secrets
from datetime import timedelta
from html import escape as html_escape

from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from marketplace.models import Order, Product, PromoCode, TelegramAuthSession, TelegramBotVisitor, UserProfile
from marketplace.serializers import serialize_user
from marketplace.throttles import AuthRateThrottle
from marketplace.services.telegram import (
    PAYMENT_LABELS,
    STATUS_LABELS,
    STATUS_PROGRESS,
    WELCOME_BANNER_URL,
    answer_callback_query,
    edit_telegram_media_or_replace,
    format_sum,
    get_bot_config,
    get_or_create_telegram_user,
    resolve_public_image_url,
    send_telegram_message,
    send_telegram_photo,
    verify_widget_data,
)

CATEGORY_EMOJI = {
    'Электроника': '📱',
    'Одежда': '👕',
    'Обувь': '👟',
    'Красота': '✨',
    'Дом': '🏠',
    'Спорт': '🏋️',
    'Детские товары': '🧸',
    'Аксессуары': '🎧',
    'Продукты': '🛒',
}


def _main_keyboard():
    return {
        'inline_keyboard': [
            [
                {'text': '🔥 Chegirmalar', 'callback_data': 'deals:0'},
                {'text': '🛍 Katalog', 'callback_data': 'catalog'},
            ],
            [
                {'text': '📦 Buyurtmalarim', 'callback_data': 'orders'},
                {'text': '🎁 Promokodlar', 'callback_data': 'promos'},
            ],
            [
                {'text': '👤 Profilim', 'callback_data': 'profile'},
                {'text': '📞 Yordam', 'callback_data': 'help'},
            ],
            [
                {'text': '📲 Android APK', 'callback_data': 'app'},
                {'text': '🛍 Saytni ochish', 'url': 'https://birklik.uz/'},
            ],
        ]
    }


def _back_home_keyboard():
    return {
        'inline_keyboard': [
            [
                {'text': '🔥 Chegirmalar', 'callback_data': 'deals:0'},
                {'text': '🛍 Katalog', 'callback_data': 'catalog'},
            ],
            [
                {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
                {'text': '🌐 Birklik.uz', 'url': 'https://birklik.uz/'},
            ],
        ]
    }


def _product_photo_url(product):
    if not product:
        return ''
    candidates = [product.img]
    if isinstance(product.imgs, list):
        candidates.extend(product.imgs)
    for url in candidates:
        resolved = resolve_public_image_url(url)
        if resolved:
            return resolved
    return ''


def _format_product_caption(product, prefix='✨'):
    discount_line = ''
    if product.old_price and product.old_price > product.price:
        pct = round((product.old_price - product.price) * 100 / product.old_price)
        discount_line = (
            f'<s>{format_sum(product.old_price)}</s>  '
            f'<b>{format_sum(product.price)}</b>  🔥 <b>-{pct}%</b>'
        )
    else:
        discount_line = f'<b>{format_sum(product.price)}</b>'

    badge = f'  •  <i>{html_escape(product.badge)}</i>' if product.badge else ''
    desc = f'\n\n{html_escape(product.desc)}' if product.desc else ''
    stock_text = f'✅ Sotuvda: {product.stock} dona' if product.stock > 0 else '❌ Tugagan'
    cat_emoji = CATEGORY_EMOJI.get(product.cat, '🏷')

    return (
        f'{prefix} <b>{html_escape(product.name)}</b>\n'
        f'{cat_emoji} {html_escape(product.cat)}{badge}\n\n'
        f'💰 {discount_line}\n'
        f'⭐ {product.rating:.1f} ({product.reviews_count} ta sharh)  •  {stock_text}'
        f'{desc}'
    )


def _product_carousel_keyboard(product, idx, total, nav_prefix):
    rows = [
        [{'text': '🛒 Mahsulotni ochish', 'url': f'https://birklik.uz/product/{product.id}'}]
    ]
    if total > 1:
        prev_idx = (idx - 1) % total
        next_idx = (idx + 1) % total
        rows.append([
            {'text': '⬅️ Oldingi', 'callback_data': f'{nav_prefix}:{prev_idx}'},
            {'text': f'{idx + 1}/{total}', 'callback_data': 'noop'},
            {'text': 'Keyingi ➡️', 'callback_data': f'{nav_prefix}:{next_idx}'},
        ])
    rows.append([
        {'text': '🛍 Katalog', 'callback_data': 'catalog'},
        {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
    ])
    return {'inline_keyboard': rows}


def _send_welcome(chat_id, first_name='', edit_message_id=None):
    greeting_name = f', {html_escape(first_name)}' if first_name else ''
    caption = (
        f'✨ <b>Birklik rasmiy botiga xush kelibsiz{greeting_name}!</b>\n\n'
        'O‘zbekistonning zamonaviy marketpleysi endi Telegram’da:\n'
        '• 🔥 <b>Chegirmalar</b> — rasmlar va narxlar bilan\n'
        '• 🛍 <b>Katalog</b> va tez <b>qidiruv</b> (istalgan so‘z yozing)\n'
        '• 📦 <b>Buyurtmalar</b> holati va PVZ kodi\n'
        '• 🎁 <b>Faol promokodlar</b>\n'
        '• 🔐 <b>1 bosishda kirish</b> saytga'
    )
    if edit_message_id:
        edit_telegram_media_or_replace(
            chat_id,
            edit_message_id,
            WELCOME_BANNER_URL,
            caption,
            reply_markup=_main_keyboard(),
        )
    else:
        send_telegram_photo(
            chat_id,
            WELCOME_BANNER_URL,
            caption,
            reply_markup=_main_keyboard(),
        )


def _send_deals(chat_id, idx=0, edit_message_id=None):
    qs = list(
        Product.objects.filter(old_price__isnull=False, old_price__gt=F('price'), stock__gt=0)
        .order_by('-rating', 'price')[:12]
    )
    if not qs:
        qs = list(Product.objects.filter(stock__gt=0).order_by('-rating')[:8])
    if not qs:
        send_telegram_message(chat_id, '📭 Hozircha chegirmali mahsulotlar yo‘q.', reply_markup=_back_home_keyboard())
        return
    idx = idx % len(qs)
    product = qs[idx]
    caption = _format_product_caption(product, prefix='🔥')
    photo = _product_photo_url(product)
    kb = _product_carousel_keyboard(product, idx, len(qs), 'deals')
    if edit_message_id:
        edit_telegram_media_or_replace(chat_id, edit_message_id, photo, caption, reply_markup=kb)
    else:
        send_telegram_photo(chat_id, photo, caption, reply_markup=kb)


def _get_categories():
    return list(
        Product.objects.values('cat')
        .annotate(cnt=Count('id'))
        .order_by('-cnt', 'cat')
    )


def _send_catalog(chat_id, edit_message_id=None):
    cats = _get_categories()
    if not cats:
        send_telegram_message(chat_id, '📭 Katalog hozircha bo‘sh.', reply_markup=_back_home_keyboard())
        return
    text = (
        '🛍 <b>Birklik katalogi</b>\n\n'
        'Kategoriyani tanlang — mahsulotlarni rasm va narxi bilan ko‘rsatamiz:\n'
        '<i>Yoki istalgan mahsulot nomini chatga yozib qidiring 🔍</i>'
    )
    rows = []
    for i in range(0, len(cats), 2):
        pair = cats[i:i + 2]
        row = []
        for offset, c in enumerate(pair):
            cat_name = c['cat']
            emoji = CATEGORY_EMOJI.get(cat_name, '🏷')
            row.append({
                'text': f"{emoji} {cat_name} ({c['cnt']})",
                'callback_data': f'cat:{i + offset}:0',
            })
        rows.append(row)
    rows.append([
        {'text': '🔥 Chegirmalar', 'callback_data': 'deals:0'},
        {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
    ])
    kb = {'inline_keyboard': rows}
    if edit_message_id:
        edit_telegram_media_or_replace(chat_id, edit_message_id, WELCOME_BANNER_URL, text, reply_markup=kb)
    else:
        send_telegram_photo(chat_id, WELCOME_BANNER_URL, text, reply_markup=kb)


def _send_category_product(chat_id, cat_idx, item_idx=0, edit_message_id=None):
    cats = _get_categories()
    if not cats:
        _send_catalog(chat_id, edit_message_id=edit_message_id)
        return
    cat_idx = cat_idx % len(cats)
    cat_name = cats[cat_idx]['cat']
    items = list(Product.objects.filter(cat=cat_name).order_by('-rating', 'price')[:12])
    if not items:
        send_telegram_message(chat_id, '📭 Bu kategoriyada hozircha mahsulot yo‘q.', reply_markup=_back_home_keyboard())
        return
    item_idx = item_idx % len(items)
    product = items[item_idx]
    emoji = CATEGORY_EMOJI.get(cat_name, '🏷')
    caption = _format_product_caption(product, prefix=emoji)
    photo = _product_photo_url(product)
    kb = _product_carousel_keyboard(product, item_idx, len(items), f'cat:{cat_idx}')
    if edit_message_id:
        edit_telegram_media_or_replace(chat_id, edit_message_id, photo, caption, reply_markup=kb)
    else:
        send_telegram_photo(chat_id, photo, caption, reply_markup=kb)


def _send_search(chat_id, query):
    q = (query or '').strip()
    if not q:
        send_telegram_message(
            chat_id,
            '🔍 <b>Mahsulot qidirish</b>\n\n'
            'Shunchaki mahsulot nomini yozing yoki:\n'
            '<code>/search iphone</code>\n'
            '<code>/search krossovka</code>',
            reply_markup=_back_home_keyboard(),
        )
        return

    matches = list(
        Product.objects.filter(
            Q(name__icontains=q) | Q(desc__icontains=q) | Q(cat__icontains=q) | Q(subcat__icontains=q)
        ).order_by('-rating', 'price')[:6]
    )
    if not matches:
        send_telegram_message(
            chat_id,
            f'😕 «<b>{html_escape(q)}</b>» bo‘yicha mahsulot topilmadi.\n'
            'Boshqa so‘z bilan urinib ko‘ring yoki katalogdan tanlang.',
            reply_markup=_back_home_keyboard(),
        )
        return

    top = matches[0]
    caption = _format_product_caption(top, prefix='🔍')
    if len(matches) > 1:
        extra = '\n\n<b>Yana topildi:</b>\n' + '\n'.join(
            f'• {html_escape(p.name)} — <b>{format_sum(p.price)}</b>' for p in matches[1:5]
        )
        caption += extra
    rows = [[{'text': f'🛒 {top.name[:28]}', 'url': f'https://birklik.uz/product/{top.id}'}]]
    for p in matches[1:4]:
        rows.append([{'text': f'↗️ {p.name[:26]} — {format_sum(p.price)}', 'url': f'https://birklik.uz/product/{p.id}'}])
    rows.append([
        {'text': '🛍 Katalog', 'callback_data': 'catalog'},
        {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
    ])
    send_telegram_photo(chat_id, _product_photo_url(top), caption, reply_markup={'inline_keyboard': rows})


def _send_promos(chat_id, edit_message_id=None):
    promos = list(PromoCode.objects.filter(active=True).order_by('-value')[:8])
    if promos:
        lines = ['🎁 <b>Faol promokodlar Birklik:</b>\n<i>Nusxalash uchun kod ustiga bosing 👇</i>\n']
        for p in promos:
            benefit = f'-{p.value}%' if p.promo_type == 'percent' else f'-{format_sum(p.value)}'
            min_txt = f' (min. {format_sum(p.min_order)})' if p.min_order else ''
            desc_txt = f'\n   {html_escape(p.desc)}' if p.desc else ''
            lines.append(f'• <code>{html_escape(p.code)}</code> — <b>{benefit}</b>{min_txt}{desc_txt}')
        text = '\n'.join(lines)
    else:
        text = (
            '🎁 <b>Faol promokodlar Birklik:</b>\n\n'
            '• <code>BIRKLIK10</code> — <b>-10%</b> barcha buyurtmalarga\n'
            '• <code>WELCOME15</code> — <b>-15%</b> birinchi buyurtmaga\n'
            '• <code>SALE50</code> — <b>-50 000 so‘m</b> chegirma'
        )
    kb = {
        'inline_keyboard': [
            [{'text': '🛒 Savatga o‘tish', 'url': 'https://birklik.uz/cart'}],
            [
                {'text': '🔥 Chegirmalar', 'callback_data': 'deals:0'},
                {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
            ],
        ]
    }
    if edit_message_id:
        edit_telegram_media_or_replace(chat_id, edit_message_id, WELCOME_BANNER_URL, text, reply_markup=kb)
    else:
        send_telegram_photo(chat_id, WELCOME_BANNER_URL, text, reply_markup=kb)


def _send_orders(chat_id, tg_id, edit_message_id=None):
    prof = UserProfile.objects.select_related('user').filter(telegram_id=tg_id).first()
    if not prof:
        text = (
            '📦 <b>Buyurtmalarim</b>\n\n'
            'Sizning Telegram hali Birklik hisobiga ulanmagan.\n'
            'Saytdagi <b>«Войти → Telegram»</b> tugmasi orqali 1 bosishda ulang!'
        )
        kb = {
            'inline_keyboard': [
                [{'text': '🔐 Birklik’ga kirish', 'url': 'https://birklik.uz/'}],
                [{'text': '🏠 Bosh menyu', 'callback_data': 'home'}],
            ]
        }
        send_telegram_message(chat_id, text, reply_markup=kb)
        return

    orders = list(Order.objects.prefetch_related('items').filter(user=prof.user)[:5])
    if not orders:
        text = (
            '📭 <b>Hozircha buyurtmalaringiz yo‘q.</b>\n\n'
            'Chegirmalar va katalogdan yoqqan mahsulotni tanlab, 1 klikda buyurtma bering!'
        )
        send_telegram_message(chat_id, text, reply_markup=_back_home_keyboard())
        return

    lines = ['📦 <b>Oxirgi buyurtmalaringiz:</b>\n']
    for o in orders:
        st = STATUS_LABELS.get(o.status, o.status)
        prog = STATUS_PROGRESS.get(o.status, '')
        pay = PAYMENT_LABELS.get(o.payment_status, o.payment_status)
        item_cnt = sum(i.qty for i in o.items.all())
        lines.append(
            f'━━━━━━━━━━━━━━━━\n'
            f'🧾 <b>#{html_escape(o.id)}</b> — <b>{format_sum(o.total)}</b> ({item_cnt} dona)\n'
            f'{st}\n'
            f'{prog}\n'
            f'To‘lov: {pay}\n'
            f'📍 {html_escape(o.city)} — {html_escape(o.pickup_point or "PVZ")}\n'
            f'🔑 PVZ kodi: <code>{html_escape(o.pickup_code)}</code>'
        )
    kb = {
        'inline_keyboard': [
            [{'text': '📦 Saytda batafsil', 'url': 'https://birklik.uz/profile?tab=orders'}],
            [
                {'text': '🔥 Chegirmalar', 'callback_data': 'deals:0'},
                {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
            ],
        ]
    }
    send_telegram_message(chat_id, '\n'.join(lines), reply_markup=kb)


def _send_profile(chat_id, tg_id):
    prof = UserProfile.objects.select_related('user').filter(telegram_id=tg_id).first()
    if not prof:
        send_telegram_message(
            chat_id,
            '👤 <b>Mening profilim</b>\n\n'
            'Telegram hisobingiz Birklik profiliga ulanmagan.\n'
            'Saytda <b>«Войти → Telegram»</b> tugmasini bosing — bonuslar va buyurtmalar shu yerda ko‘rinadi.',
            reply_markup={
                'inline_keyboard': [
                    [{'text': '🔐 Saytda ulash', 'url': 'https://birklik.uz/profile'}],
                    [{'text': '🏠 Bosh menyu', 'callback_data': 'home'}],
                ]
            },
        )
        return

    user = prof.user
    orders_cnt = Order.objects.filter(user=user).count()
    full_name = f"{user.first_name} {prof.surname}".strip() or user.username
    tg_handle = f'@{html_escape(prof.telegram_username)}' if prof.telegram_username else 'Ulangan ✅'
    text = (
        f'👤 <b>{html_escape(full_name)}</b>\n'
        f'━━━━━━━━━━━━━━━━\n'
        f'💬 Telegram: {tg_handle}\n'
        f'🏙 Shahar: {html_escape(prof.city)}\n'
        f'💎 Bonuslar: <b>{format_sum(prof.bonus)}</b>\n'
        f'📦 Buyurtmalar: <b>{orders_cnt} ta</b>\n'
        f'🔔 Bildirishnomalar: <b>yoqilgan</b>'
    )
    kb = {
        'inline_keyboard': [
            [{'text': '👤 Profilni ochish', 'url': 'https://birklik.uz/profile'}],
            [
                {'text': '📦 Buyurtmalarim', 'callback_data': 'orders'},
                {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
            ],
        ]
    }
    send_telegram_message(chat_id, text, reply_markup=kb)


def _send_help(chat_id):
    text = (
        '📞 <b>Birklik — Yordam va ma’lumot</b>\n\n'
        '🚚 <b>Yetkazib berish:</b> PVZ ga bepul (1–2 kun) yoki kuryer bilan\n'
        '💳 <b>To‘lov:</b> Payme, Click, Uzum, karta yoki naqd\n'
        '↩️ <b>Qaytarish:</b> 10 kun ichida oson qaytarish\n'
        '🌐 <b>Sayt:</b> https://birklik.uz/\n\n'
        '<b>Bot buyruqlari:</b>\n'
        '/start — Bosh menyu\n'
        '/deals — 🔥 Chegirmalar (rasmlar bilan)\n'
        '/catalog — 🛍 Katalog\n'
        '/search <i>so‘z</i> — 🔍 Qidirish\n'
        '/orders — 📦 Buyurtmalarim\n'
        '/promos — 🎁 Promokodlar\n'
        '/profile — 👤 Profilim\n'
        '/app — 📲 Android ilovani yuklash (APK)\n'
        '/help — 📞 Yordam\n\n'
        '<i>Maslahat: istalgan mahsulot nomini shunchaki chatga yozing!</i>'
    )
    send_telegram_message(chat_id, text, reply_markup=_back_home_keyboard())


def _send_app(chat_id, edit_message_id=None):
    caption = (
        '📲 <b>Birklik Android ilovasi (.APK)</b>\n\n'
        '• Telefonda ilova kabi to‘liq ekranda ochiladi\n'
        '• Telegram orqali 1 bosishda kirish (@BirklikUzBot)\n'
        '• Saytdagi barcha yangilanishlar avtomatik ko‘rinadi\n'
        '• Android 6.0+ uchun\n\n'
        '<i>O‘rnatish: APK ni yuklab oling → faylni oching → «O‘rnatish» ni bosing.</i>'
    )
    kb = {
        'inline_keyboard': [
            [{'text': '⬇️ birklik.apk yuklab olish', 'url': 'https://birklik.uz/download/birklik.apk'}],
            [
                {'text': '🛍 Saytda ochish', 'url': 'https://birklik.uz/'},
                {'text': '🏠 Bosh menyu', 'callback_data': 'home'},
            ],
        ]
    }
    if edit_message_id:
        edit_telegram_media_or_replace(chat_id, edit_message_id, WELCOME_BANNER_URL, caption, reply_markup=kb)
    else:
        send_telegram_photo(chat_id, WELCOME_BANNER_URL, caption, reply_markup=kb)


@api_view(['GET'])
def telegram_config_view(request):
    cfg = get_bot_config()
    return Response({
        'ok': True,
        'enabled': cfg['enabled'],
        'botUsername': cfg['username'] if cfg['enabled'] else '',
    })


@api_view(['POST'])
@throttle_classes([AuthRateThrottle])
def telegram_auth_start_view(request):
    cfg = get_bot_config()
    if not cfg['enabled']:
        return Response({
            'ok': False,
            'error': 'Telegram bot hali sozlanmagan (TELEGRAM_BOT_TOKEN / TELEGRAM_BOT_USERNAME)',
        }, status=503)

    mode = str(request.data.get('mode') or 'login').lower()
    link_user = request.user if (mode == 'link' and request.user.is_authenticated) else None
    code = secrets.token_urlsafe(16)
    expires_at = timezone.now() + timedelta(minutes=5)

    TelegramAuthSession.objects.create(
        code=code,
        link_user=link_user,
        expires_at=expires_at,
        status='pending',
    )
    prefix = 'link_' if link_user else 'login_'
    deep_link = f"https://t.me/{cfg['username']}?start={prefix}{code}"
    return Response({
        'ok': True,
        'code': code,
        'botUsername': cfg['username'],
        'deepLink': deep_link,
        'expiresAt': expires_at.isoformat(),
    })


@api_view(['GET'])
def telegram_auth_status_view(request, code):
    session = TelegramAuthSession.objects.select_related('user').filter(code=code).first()
    if not session:
        return Response({'ok': False, 'status': 'not_found'}, status=404)
    if session.expires_at < timezone.now() and session.status == 'pending':
        return Response({'ok': True, 'status': 'expired'})
    if session.status == 'verified' and session.user:
        token_key = session.token_key
        user_data = serialize_user(session.user)
        session.status = 'consumed'
        session.token_key = ''
        session.save(update_fields=['status', 'token_key'])
        return Response({
            'ok': True,
            'status': 'verified',
            'token': token_key,
            'user': user_data,
        })
    return Response({'ok': True, 'status': session.status})


@api_view(['POST'])
@throttle_classes([AuthRateThrottle])
def telegram_widget_auth_view(request):
    cfg = get_bot_config()
    if not cfg['token']:
        return Response({'ok': False, 'error': 'Telegram bot hali sozlanmagan'}, status=503)

    data = request.data if isinstance(request.data, dict) else {}
    if not verify_widget_data(data, cfg['token']):
        return Response({'ok': False, 'error': 'Telegram imzosi noto‘g‘ri yoki muddati tugagan'}, status=401)

    try:
        tg_id = int(data.get('id'))
    except (TypeError, ValueError):
        return Response({'ok': False, 'error': 'Telegram ID noto‘g‘ri'}, status=400)

    user = get_or_create_telegram_user(
        tg_id=tg_id,
        first_name=str(data.get('first_name') or ''),
        last_name=str(data.get('last_name') or ''),
        username=str(data.get('username') or ''),
        chat_id=tg_id,
    )
    token, _ = Token.objects.get_or_create(user=user)
    return Response({'ok': True, 'token': token.key, 'user': serialize_user(user)})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def telegram_unlink_view(request):
    profile, _ = UserProfile.objects.get_or_create(user=request.user, defaults={'phone': request.user.username})
    profile.telegram_id = None
    profile.telegram_chat_id = None
    profile.telegram_username = ''
    profile.save(update_fields=['telegram_id', 'telegram_chat_id', 'telegram_username'])
    return Response({'ok': True, 'user': serialize_user(request.user)})


def _track_bot_visitor(sender, chat_id, action=''):
    tg_id = (sender or {}).get('id')
    if not tg_id or not chat_id:
        return
    try:
        tg_id_int = int(tg_id)
        chat_id_int = int(chat_id)
    except (TypeError, ValueError):
        return
    first = str((sender or {}).get('first_name') or '').strip()[:100]
    last = str((sender or {}).get('last_name') or '').strip()[:100]
    uname = str((sender or {}).get('username') or '').strip().lstrip('@')[:100]
    act = str(action or '').strip()[:120]
    try:
        visitor, created = TelegramBotVisitor.objects.get_or_create(
            tg_id=tg_id_int,
            defaults={
                'chat_id': chat_id_int,
                'first_name': first,
                'last_name': last,
                'username': uname,
                'interactions': 1,
                'last_action': act,
            },
        )
        if not created:
            TelegramBotVisitor.objects.filter(tg_id=tg_id_int).update(
                chat_id=chat_id_int,
                first_name=first or visitor.first_name,
                last_name=last or visitor.last_name,
                username=uname or visitor.username,
                interactions=F('interactions') + 1,
                last_action=act or visitor.last_action,
                last_seen=timezone.now(),
            )
    except Exception:
        pass


def _send_admin_stats(chat_id, tg_id):
    cfg = get_bot_config()
    admin_id = str(cfg.get('admin_chat_id') or '').strip()
    if not admin_id or (str(chat_id) != admin_id and str(tg_id) != admin_id):
        send_telegram_message(chat_id, '⛔ Bu buyruq faqat administrator uchun.', reply_markup=_back_home_keyboard())
        return

    now = timezone.now()
    since_24h = now - timedelta(hours=24)
    total_visitors = TelegramBotVisitor.objects.count()
    active_24h = TelegramBotVisitor.objects.filter(last_seen__gte=since_24h).count()
    linked_users = UserProfile.objects.filter(telegram_id__isnull=False).count()
    total_orders = Order.objects.count()
    latest = list(TelegramBotVisitor.objects.all()[:10])

    lines = [
        '📊 <b>Birklik Bot Statistikasi</b>',
        '━━━━━━━━━━━━━━━━',
        f'👥 Bot foydalanuvchilari: <b>{total_visitors}</b>',
        f'🟢 Oxirgi 24 soatda faol: <b>{active_24h}</b>',
        f'🔐 Saytga ulangan: <b>{linked_users}</b>',
        f'📦 Jami buyurtmalar: <b>{total_orders}</b>\n',
        '<b>Oxirgi foydalanuvchilar:</b>',
    ]
    if not latest:
        lines.append('• Hozircha yozuvlar yo‘q')
    else:
        for v in latest:
            name = html_escape(f'{v.first_name} {v.last_name}'.strip() or f'ID {v.tg_id}')
            handle = f'@{html_escape(v.username)}' if v.username else f'<code>{v.tg_id}</code>'
            local_dt = (v.last_seen + timedelta(hours=5)).strftime('%d.%m %H:%M')
            act = html_escape(v.last_action[:26]) if v.last_action else '—'
            lines.append(f'• <b>{name}</b> ({handle}) — {v.interactions}× · {act} · <i>{local_dt}</i>')

    send_telegram_message(chat_id, '\n'.join(lines), reply_markup=_back_home_keyboard())


def _handle_callback_query(cq):
    cq_id = cq.get('id')
    data = str(cq.get('data') or '').strip()
    sender = cq.get('from') or {}
    msg = cq.get('message') or {}
    chat = msg.get('chat') or {}
    chat_id = chat.get('id')
    message_id = msg.get('message_id')
    tg_id = sender.get('id')
    first_name = str(sender.get('first_name') or '')

    if data == 'noop':
        answer_callback_query(cq_id)
        return
    answer_callback_query(cq_id)
    if not chat_id or not tg_id:
        return
    _track_bot_visitor(sender, chat_id, f'btn:{data}')

    if data == 'home':
        _send_welcome(chat_id, first_name=first_name, edit_message_id=message_id)
    elif data.startswith('deals:'):
        try:
            idx = int(data.split(':', 1)[1])
        except ValueError:
            idx = 0
        _send_deals(chat_id, idx=idx, edit_message_id=message_id)
    elif data == 'catalog':
        _send_catalog(chat_id, edit_message_id=message_id)
    elif data.startswith('cat:'):
        parts = data.split(':')
        try:
            cat_idx = int(parts[1])
            item_idx = int(parts[2]) if len(parts) > 2 else 0
        except ValueError:
            cat_idx, item_idx = 0, 0
        _send_category_product(chat_id, cat_idx, item_idx, edit_message_id=message_id)
    elif data == 'promos':
        _send_promos(chat_id, edit_message_id=message_id)
    elif data == 'orders':
        _send_orders(chat_id, tg_id)
    elif data == 'profile':
        _send_profile(chat_id, tg_id)
    elif data == 'app':
        _send_app(chat_id, edit_message_id=message_id)
    elif data == 'help':
        _send_help(chat_id)


@api_view(['POST'])
def telegram_webhook_view(request, secret):
    cfg = get_bot_config()
    expected = cfg['webhook_secret']
    if not expected or not hmac.compare_digest(str(secret), expected):
        return Response({'ok': False}, status=403)

    header_secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token', '')
    if header_secret and not hmac.compare_digest(header_secret, expected):
        return Response({'ok': False}, status=403)

    update = request.data if isinstance(request.data, dict) else {}
    if 'callback_query' in update and isinstance(update['callback_query'], dict):
        _handle_callback_query(update['callback_query'])
        return Response({'ok': True})

    message = update.get('message') or {}
    chat = message.get('chat') or {}
    sender = message.get('from') or {}
    chat_id = chat.get('id')
    tg_id = sender.get('id')
    text = str(message.get('text') or '').strip()

    if not chat_id or not tg_id:
        return Response({'ok': True})

    _track_bot_visitor(sender, chat_id, text[:80] if text else 'message')

    first_name = str(sender.get('first_name') or '')
    last_name = str(sender.get('last_name') or '')
    username = str(sender.get('username') or '')

    if text.startswith('/start'):
        parts = text.split(maxsplit=1)
        payload = parts[1].strip() if len(parts) > 1 else ''

        if payload.startswith('login_') or payload.startswith('link_'):
            is_link = payload.startswith('link_')
            code = payload[len('link_'):] if is_link else payload[len('login_'):]
            session = TelegramAuthSession.objects.select_related('link_user').filter(code=code).first()
            if not session or session.status != 'pending' or session.expires_at < timezone.now():
                send_telegram_message(
                    chat_id,
                    '⚠️ Kirish havolasi muddati tugagan. Iltimos, Birklik saytida qaytadan urinib ko‘ring.',
                    reply_markup=_main_keyboard(),
                )
                return Response({'ok': True})

            if is_link and session.link_user:
                conflict = UserProfile.objects.filter(telegram_id=tg_id).exclude(user=session.link_user).first()
                if conflict:
                    conflict.telegram_id = None
                    conflict.telegram_chat_id = None
                    conflict.telegram_username = ''
                    conflict.save(update_fields=['telegram_id', 'telegram_chat_id', 'telegram_username'])
                prof, _ = UserProfile.objects.get_or_create(
                    user=session.link_user, defaults={'phone': session.link_user.username}
                )
                prof.telegram_id = int(tg_id)
                prof.telegram_chat_id = int(chat_id)
                prof.telegram_username = username.lstrip('@')[:80]
                prof.save(update_fields=['telegram_id', 'telegram_chat_id', 'telegram_username'])
                user = session.link_user
                msg = (
                    f'✅ <b>Telegram muvaffaqiyatli ulandi!</b>\n'
                    f'Endi buyurtma holati, to‘lov va PVZ kodi shu yerda keladi.\n\n'
                    f'Salom, {html_escape(user.first_name or user.username)}!'
                )
            else:
                user = get_or_create_telegram_user(
                    tg_id=tg_id,
                    first_name=first_name,
                    last_name=last_name,
                    username=username,
                    chat_id=chat_id,
                )
                msg = (
                    f'✅ <b>Birklik hisobingiz tasdiqlandi!</b>\n'
                    f'Saytga qayting — avtomatik kirish amalga oshirilmoqda.\n\n'
                    f'Salom, {html_escape(user.first_name or user.username)}!'
                )

            tok, _ = Token.objects.get_or_create(user=user)
            session.user = user
            session.token_key = tok.key
            session.status = 'verified'
            session.save(update_fields=['user', 'token_key', 'status'])
            send_telegram_photo(chat_id, WELCOME_BANNER_URL, msg, reply_markup=_main_keyboard())
            return Response({'ok': True})

        _send_welcome(chat_id, first_name=first_name)
        return Response({'ok': True})

    cmd = text.split(maxsplit=1)[0].split('@')[0].lower() if text.startswith('/') else ''
    arg = text.split(maxsplit=1)[1].strip() if len(text.split(maxsplit=1)) > 1 else ''

    if cmd in ('/deals', '/sale', '/skidki'):
        _send_deals(chat_id, idx=0)
    elif cmd in ('/catalog', '/katalog'):
        _send_catalog(chat_id)
    elif cmd in ('/search', '/find'):
        _send_search(chat_id, arg)
    elif cmd in ('/promos', '/promo'):
        _send_promos(chat_id)
    elif cmd == '/orders':
        _send_orders(chat_id, tg_id)
    elif cmd == '/profile':
        _send_profile(chat_id, tg_id)
    elif cmd == '/stats':
        _send_admin_stats(chat_id, tg_id)
    elif cmd in ('/app', '/apk', '/download'):
        _send_app(chat_id)
    elif cmd == '/help':
        _send_help(chat_id)
    elif text and not text.startswith('/'):
        _send_search(chat_id, text)
    else:
        _send_help(chat_id)

    return Response({'ok': True})
