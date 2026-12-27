import hashlib
import hmac
import json
import os
import threading
import time
import urllib.request
from django.contrib.auth.models import User
from django.db import transaction
from marketplace.models import UserProfile


WELCOME_BANNER_URL = os.environ.get(
    'TELEGRAM_WELCOME_BANNER_URL',
    'https://birklik.uz/images/bot/birklik-bot-welcome.png',
).strip()

STATUS_LABELS = {
    'processing': '⏳ Qabul qilindi (В обработке)',
    'shipping': '🚚 Yo‘lda (В пути)',
    'delivered': '✅ Yetkazildi (Доставлен)',
    'cancelled': '❌ Bekor qilindi (Отменён)',
}

STATUS_PROGRESS = {
    'processing': '🟦⬜⬜  33% — tayyorlanmoqda',
    'shipping': '🟦🟦⬜  66% — yo‘lda',
    'delivered': '🟩🟩🟩  100% — yetkazildi',
    'cancelled': '🟥⬜⬜  bekor qilindi',
}

PAYMENT_LABELS = {
    'paid': '✅ To‘langan',
    'pending': '⏳ Kutilmoqda',
    'cash': '💵 Naqd',
}


def format_sum(value):
    try:
        return f"{int(value or 0):,}".replace(',', ' ') + " so‘m"
    except (TypeError, ValueError):
        return f"{value} so‘m"


def get_bot_config():
    token = os.environ.get('TELEGRAM_BOT_TOKEN', '').strip()
    username = os.environ.get('TELEGRAM_BOT_USERNAME', '').strip().lstrip('@')
    admin_chat_id = os.environ.get('TELEGRAM_CHAT_ID', '').strip()
    webhook_secret = os.environ.get('TELEGRAM_WEBHOOK_SECRET', '').strip()
    return {
        'token': token,
        'username': username,
        'admin_chat_id': admin_chat_id,
        'webhook_secret': webhook_secret,
        'enabled': bool(token and username),
    }


def _api_call(token, method, payload, timeout=8):
    url = f"https://api.telegram.org/bot{token}/{method}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode('utf-8'))


def _dispatch_async(fn):
    threading.Thread(target=fn, daemon=True).start()


def send_telegram_message(chat_id, text, reply_markup=None, parse_mode='HTML'):
    cfg = get_bot_config()
    if not cfg['token'] or not chat_id:
        return

    def _send():
        try:
            payload = {
                'chat_id': chat_id,
                'text': text,
                'disable_web_page_preview': True,
            }
            if parse_mode:
                payload['parse_mode'] = parse_mode
            if reply_markup:
                payload['reply_markup'] = reply_markup
            _api_call(cfg['token'], 'sendMessage', payload)
        except Exception:
            pass

    _dispatch_async(_send)


def send_telegram_photo(chat_id, photo_url, caption='', reply_markup=None, parse_mode='HTML', fallback_to_text=True):
    cfg = get_bot_config()
    if not cfg['token'] or not chat_id:
        return
    if not photo_url:
        if fallback_to_text and caption:
            send_telegram_message(chat_id, caption, reply_markup=reply_markup, parse_mode=parse_mode)
        return

    def _send():
        try:
            payload = {
                'chat_id': chat_id,
                'photo': photo_url,
                'caption': caption[:1024] if caption else '',
            }
            if parse_mode:
                payload['parse_mode'] = parse_mode
            if reply_markup:
                payload['reply_markup'] = reply_markup
            _api_call(cfg['token'], 'sendPhoto', payload, timeout=12)
        except Exception:
            if fallback_to_text and caption:
                try:
                    msg_payload = {
                        'chat_id': chat_id,
                        'text': caption,
                        'disable_web_page_preview': True,
                    }
                    if parse_mode:
                        msg_payload['parse_mode'] = parse_mode
                    if reply_markup:
                        msg_payload['reply_markup'] = reply_markup
                    _api_call(cfg['token'], 'sendMessage', msg_payload)
                except Exception:
                    pass

    _dispatch_async(_send)


def edit_telegram_media_or_replace(chat_id, message_id, photo_url, caption, reply_markup=None, parse_mode='HTML'):
    cfg = get_bot_config()
    if not cfg['token'] or not chat_id:
        return

    def _run():
        if message_id and photo_url:
            try:
                media = {'type': 'photo', 'media': photo_url, 'caption': caption[:1024]}
                if parse_mode:
                    media['parse_mode'] = parse_mode
                payload = {'chat_id': chat_id, 'message_id': message_id, 'media': media}
                if reply_markup:
                    payload['reply_markup'] = reply_markup
                _api_call(cfg['token'], 'editMessageMedia', payload, timeout=12)
                return
            except Exception:
                pass
        if message_id and not photo_url:
            try:
                payload = {
                    'chat_id': chat_id,
                    'message_id': message_id,
                    'text': caption,
                    'disable_web_page_preview': True,
                }
                if parse_mode:
                    payload['parse_mode'] = parse_mode
                if reply_markup:
                    payload['reply_markup'] = reply_markup
                _api_call(cfg['token'], 'editMessageText', payload)
                return
            except Exception:
                pass
        # Fallback: delete old message if possible and send a fresh card
        if message_id:
            try:
                _api_call(cfg['token'], 'deleteMessage', {'chat_id': chat_id, 'message_id': message_id})
            except Exception:
                pass
        if photo_url:
            try:
                payload = {'chat_id': chat_id, 'photo': photo_url, 'caption': caption[:1024]}
                if parse_mode:
                    payload['parse_mode'] = parse_mode
                if reply_markup:
                    payload['reply_markup'] = reply_markup
                _api_call(cfg['token'], 'sendPhoto', payload, timeout=12)
                return
            except Exception:
                pass
        try:
            msg_payload = {'chat_id': chat_id, 'text': caption, 'disable_web_page_preview': True}
            if parse_mode:
                msg_payload['parse_mode'] = parse_mode
            if reply_markup:
                msg_payload['reply_markup'] = reply_markup
            _api_call(cfg['token'], 'sendMessage', msg_payload)
        except Exception:
            pass

    _dispatch_async(_run)


def answer_callback_query(callback_query_id, text='', show_alert=False):
    cfg = get_bot_config()
    if not cfg['token'] or not callback_query_id:
        return

    def _ack():
        try:
            payload = {'callback_query_id': callback_query_id, 'show_alert': bool(show_alert)}
            if text:
                payload['text'] = text[:200]
            _api_call(cfg['token'], 'answerCallbackQuery', payload, timeout=5)
        except Exception:
            pass

    _dispatch_async(_ack)


def notify_admin(text, reply_markup=None, photo_url=None):
    cfg = get_bot_config()
    if not cfg['admin_chat_id']:
        return
    if photo_url:
        send_telegram_photo(cfg['admin_chat_id'], photo_url, text, reply_markup=reply_markup)
    else:
        send_telegram_message(cfg['admin_chat_id'], text, reply_markup=reply_markup)


def notify_user(user, text, reply_markup=None, photo_url=None):
    if not user:
        return
    profile = getattr(user, 'profile', None)
    if profile is None:
        profile = UserProfile.objects.filter(user=user).first()
    if profile and profile.telegram_chat_id:
        if photo_url:
            send_telegram_photo(profile.telegram_chat_id, photo_url, text, reply_markup=reply_markup)
        else:
            send_telegram_message(profile.telegram_chat_id, text, reply_markup=reply_markup)


def resolve_public_image_url(url, base_url='https://birklik.uz'):
    raw = str(url or '').strip()
    if not raw or raw.startswith('data:'):
        return ''
    if raw.startswith('https://') or raw.startswith('http://'):
        return raw
    if raw.startswith('/'):
        return f"{base_url.rstrip('/')}{raw}"
    return ''


def verify_widget_data(data, bot_token):
    if not bot_token or not isinstance(data, dict):
        return False
    received_hash = str(data.get('hash', '')).strip()
    if not received_hash:
        return False
    try:
        auth_date = int(data.get('auth_date', 0))
    except (TypeError, ValueError):
        return False
    if abs(int(time.time()) - auth_date) > 86400:
        return False

    check_items = []
    for k in sorted(data.keys()):
        if k == 'hash' or data[k] is None or data[k] == '':
            continue
        check_items.append(f'{k}={data[k]}')
    data_check_string = '\n'.join(check_items)
    secret_key = hashlib.sha256(bot_token.encode('utf-8')).digest()
    calc_hash = hmac.new(secret_key, data_check_string.encode('utf-8'), hashlib.sha256).hexdigest()
    return hmac.compare_digest(calc_hash, received_hash)


def get_or_create_telegram_user(tg_id, first_name='', last_name='', username='', chat_id=None):
    tg_id = int(tg_id)
    clean_first = (first_name or username or f'User {tg_id}').strip()[:80]
    clean_last = (last_name or '').strip()[:80]
    clean_user = (username or '').strip().lstrip('@')[:80]
    target_chat = int(chat_id) if chat_id is not None else tg_id

    with transaction.atomic():
        prof = UserProfile.objects.select_for_update().select_related('user').filter(telegram_id=tg_id).first()
        if prof:
            changed = []
            if prof.telegram_chat_id != target_chat:
                prof.telegram_chat_id = target_chat
                changed.append('telegram_chat_id')
            if clean_user and prof.telegram_username != clean_user:
                prof.telegram_username = clean_user
                changed.append('telegram_username')
            if changed:
                prof.save(update_fields=changed)
            return prof.user

        uname = f'tg_{tg_id}'
        email = f'tg_{tg_id}@telegram.birklik.uz'
        user = User.objects.create_user(
            username=uname,
            email=email,
            password=None,
            first_name=clean_first,
        )
        UserProfile.objects.create(
            user=user,
            phone=uname,
            surname=clean_last,
            telegram_id=tg_id,
            telegram_chat_id=target_chat,
            telegram_username=clean_user,
        )
        return user
