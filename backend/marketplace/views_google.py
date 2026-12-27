import json
import os
import time
import urllib.parse
import urllib.request

from django.contrib.auth.models import User
from django.db import transaction
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response

from marketplace.models import UserProfile
from marketplace.serializers import serialize_user
from marketplace.throttles import AuthRateThrottle


def get_google_client_id():
    return os.environ.get('GOOGLE_CLIENT_ID', '').strip()


def verify_google_id_token(credential, client_id):
    if not credential or not client_id:
        return None, 'Google auth is not configured'

    url = f"https://oauth2.googleapis.com/tokeninfo?{urllib.parse.urlencode({'id_token': credential})}"
    try:
        req = urllib.request.Request(url, headers={'Accept': 'application/json'})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode('utf-8'))
    except Exception:
        return None, 'Не удалось проверить токен Google'

    if str(data.get('aud', '')).strip() != client_id:
        return None, 'Некорректный получатель токена Google (aud)'

    iss = str(data.get('iss', '')).strip()
    if iss not in ('https://accounts.google.com', 'accounts.google.com'):
        return None, 'Некорректный издатель токена Google'

    verified = data.get('email_verified')
    if verified not in (True, 'true', 'True', '1', 1):
        return None, 'Email в аккаунте Google не подтверждён'

    try:
        exp = int(data.get('exp', 0))
    except (TypeError, ValueError):
        return None, 'Срок действия токена Google некорректен'
    if exp <= int(time.time()):
        return None, 'Срок действия токена Google истёк'

    email = str(data.get('email', '')).strip().lower()
    sub = str(data.get('sub', '')).strip()
    if not email or not sub:
        return None, 'В ответе Google отсутствует email или идентификатор'

    return {
        'sub': sub,
        'email': email,
        'first_name': str(data.get('given_name') or data.get('name') or '').strip()[:80],
        'last_name': str(data.get('family_name') or '').strip()[:80],
    }, None


@api_view(['GET'])
def google_config_view(request):
    client_id = get_google_client_id()
    return Response({
        'ok': True,
        'enabled': bool(client_id),
        'clientId': client_id if client_id else '',
    })


@api_view(['POST'])
@throttle_classes([AuthRateThrottle])
def google_auth_view(request):
    client_id = get_google_client_id()
    if not client_id:
        return Response({
            'ok': False,
            'error': 'Google вход пока не настроен на сервере (GOOGLE_CLIENT_ID)',
        }, status=503)

    credential = str(request.data.get('credential') or '').strip()
    if not credential:
        return Response({'ok': False, 'error': 'Отсутствует токен Google'}, status=400)

    info, err = verify_google_id_token(credential, client_id)
    if err or not info:
        return Response({'ok': False, 'error': err or 'Ошибка авторизации Google'}, status=401)

    with transaction.atomic():
        user = User.objects.select_for_update().filter(email__iexact=info['email']).first()
        if user:
            profile, _ = UserProfile.objects.get_or_create(
                user=user,
                defaults={'phone': f"g_{info['sub'][:18]}", 'surname': info['last_name']},
            )
            changed_user = False
            if not user.first_name and info['first_name']:
                user.first_name = info['first_name']
                changed_user = True
            if changed_user:
                user.save(update_fields=['first_name'])
            if not profile.surname and info['last_name']:
                profile.surname = info['last_name']
                profile.save(update_fields=['surname'])
        else:
            base_uname = f"g_{info['sub'][:18]}"
            uname = base_uname
            suffix = 1
            while User.objects.filter(username=uname).exists() or UserProfile.objects.filter(phone=uname).exists():
                uname = f"{base_uname[:15]}_{suffix}"
                suffix += 1
            first_name = info['first_name'] or info['email'].split('@')[0][:80]
            user = User.objects.create_user(
                username=uname,
                email=info['email'],
                password=None,
                first_name=first_name,
            )
            UserProfile.objects.create(
                user=user,
                phone=uname,
                surname=info['last_name'],
            )

    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        'ok': True,
        'token': token.key,
        'user': serialize_user(user),
    })
