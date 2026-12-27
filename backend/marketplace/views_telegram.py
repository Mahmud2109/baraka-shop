import hmac
import secrets
from datetime import timedelta
from html import escape as html_escape

from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from marketplace.models import Order, TelegramAuthSession, UserProfile
from marketplace.serializers import serialize_user
from marketplace.services.telegram import (
    get_bot_config,
    get_or_create_telegram_user,
    send_telegram_message,
    verify_widget_data,
)

STATUS_LABELS = {
    'processing': '⏳ Qabul qilindi (В обработке)',
    'shipping': '🚚 Yo‘lda (В пути)',
    'delivered': '✅ Yetkazildi (Доставлен)',
    'cancelled': '❌ Bekor qilindi (Отменён)',
}


def _main_keyboard():
    return {
        'inline_keyboard': [
            [{'text': '🛍 Birklik ochish', 'url': 'https://birklik.uz/'}],
            [{'text': '📦 Buyurtmalarim', 'url': 'https://birklik.uz/profile?tab=orders'}],
        ]
    }


@api_view(['GET'])
def telegram_config_view(request):
    cfg = get_bot_config()
    return Response({
        'ok': True,
        'enabled': cfg['enabled'],
        'botUsername': cfg['username'] if cfg['enabled'] else '',
    })


@api_view(['POST'])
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
    message = update.get('message') or {}
    chat = message.get('chat') or {}
    sender = message.get('from') or {}
    chat_id = chat.get('id')
    tg_id = sender.get('id')
    text = str(message.get('text') or '').strip()

    if not chat_id or not tg_id:
        return Response({'ok': True})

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
            send_telegram_message(chat_id, msg, reply_markup=_main_keyboard())
            return Response({'ok': True})

        send_telegram_message(
            chat_id,
            '👋 <b>Birklik rasmiy botiga xush kelibsiz!</b>\n\n'
            '• Buyurtmalar bo‘yicha bildirishnomalar\n'
            '• Birklik’ga Telegram orqali 1 bosishda kirish\n\n'
            'Buyurtmalaringizni ko‘rish uchun /orders buyrug‘ini yuboring.',
            reply_markup=_main_keyboard(),
        )
        return Response({'ok': True})

    if text.startswith('/orders'):
        prof = UserProfile.objects.select_related('user').filter(telegram_id=tg_id).first()
        if not prof:
            send_telegram_message(
                chat_id,
                'Sizning Telegram hali Birklik hisobiga ulanmagan.\nSaytdagi «Войти → Telegram» tugmasini bosing.',
                reply_markup=_main_keyboard(),
            )
            return Response({'ok': True})
        orders = Order.objects.filter(user=prof.user)[:5]
        if not orders:
            send_telegram_message(chat_id, '📭 Hozircha buyurtmalaringiz yo‘q.', reply_markup=_main_keyboard())
            return Response({'ok': True})
        lines = ['📦 <b>Oxirgi buyurtmalaringiz:</b>\n']
        for o in orders:
            st = STATUS_LABELS.get(o.status, o.status)
            lines.append(
                f'• <b>#{html_escape(o.id)}</b> — {o.total:,} so‘m\n'
                f'  Holat: {st}\n'
                f'  PVZ kodi: <code>{html_escape(o.pickup_code)}</code>'
            )
        send_telegram_message(chat_id, '\n'.join(lines), reply_markup=_main_keyboard())
        return Response({'ok': True})

    send_telegram_message(
        chat_id,
        'ℹ️ Mavjud buyruqlar:\n/start — Boshlash\n/orders — Buyurtmalarim',
        reply_markup=_main_keyboard(),
    )
    return Response({'ok': True})
