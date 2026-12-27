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


def send_telegram_message(chat_id, text, reply_markup=None, parse_mode='HTML'):
    cfg = get_bot_config()
    if not cfg['token'] or not chat_id:
        return

    def _send():
        try:
            url = f"https://api.telegram.org/bot{cfg['token']}/sendMessage"
            payload = {
                'chat_id': chat_id,
                'text': text,
                'disable_web_page_preview': True,
            }
            if parse_mode:
                payload['parse_mode'] = parse_mode
            if reply_markup:
                payload['reply_markup'] = reply_markup
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode('utf-8'),
                headers={'Content-Type': 'application/json'},
            )
            with urllib.request.urlopen(req, timeout=6):
                pass
        except Exception:
            pass

    threading.Thread(target=_send, daemon=True).start()


def notify_admin(text, reply_markup=None):
    cfg = get_bot_config()
    if cfg['admin_chat_id']:
        send_telegram_message(cfg['admin_chat_id'], text, reply_markup=reply_markup)


def notify_user(user, text, reply_markup=None):
    if not user:
        return
    profile = getattr(user, 'profile', None)
    if profile is None:
        profile = UserProfile.objects.filter(user=user).first()
    if profile and profile.telegram_chat_id:
        send_telegram_message(profile.telegram_chat_id, text, reply_markup=reply_markup)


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
