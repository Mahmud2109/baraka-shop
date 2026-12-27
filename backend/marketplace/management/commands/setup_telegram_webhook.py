import json
import urllib.request
from django.core.management.base import BaseCommand, CommandError
from marketplace.services.telegram import get_bot_config


class Command(BaseCommand):
    help = 'Register Telegram webhook, bot commands, and profile metadata for Birklik'

    def add_arguments(self, parser):
        parser.add_argument('--base-url', default='https://birklik.uz', help='Public HTTPS base URL')

    def handle(self, *args, **options):
        cfg = get_bot_config()
        if not cfg['token'] or not cfg['webhook_secret']:
            raise CommandError('Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in environment first.')

        base = options['base_url'].rstrip('/')
        webhook_url = f"{base}/api/telegram/webhook/{cfg['webhook_secret']}"

        def call_tg(method, payload):
            req = urllib.request.Request(
                f"https://api.telegram.org/bot{cfg['token']}/{method}",
                data=json.dumps(payload).encode('utf-8'),
                headers={'Content-Type': 'application/json'},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                return json.loads(resp.read().decode('utf-8'))

        res = call_tg('setWebhook', {
            'url': webhook_url,
            'secret_token': cfg['webhook_secret'],
            'allowed_updates': ['message', 'callback_query'],
        })
        self.stdout.write(self.style.SUCCESS(f"setWebhook: {res}"))

        cmds = call_tg('setMyCommands', {
            'commands': [
                {'command': 'start', 'description': '✨ Bosh menyu'},
                {'command': 'deals', 'description': '🔥 Eng zo‘r chegirmalar'},
                {'command': 'catalog', 'description': '🛍 Katalog bo‘yicha ko‘rish'},
                {'command': 'search', 'description': '🔍 Mahsulot qidirish'},
                {'command': 'orders', 'description': '📦 Buyurtmalarim'},
                {'command': 'promos', 'description': '🎁 Faol promokodlar'},
                {'command': 'profile', 'description': '👤 Mening profilim'},
                {'command': 'app', 'description': '📲 Android APK yuklash'},
                {'command': 'help', 'description': '📞 Yordam va kontaktlar'},
            ]
        })
        self.stdout.write(self.style.SUCCESS(f"setMyCommands: {cmds}"))

        try:
            short_desc = call_tg('setMyShortDescription', {
                'short_description': 'Birklik — chegirmalar, katalog, buyurtmalar va 1 bosishda kirish!',
            })
            self.stdout.write(self.style.SUCCESS(f"setMyShortDescription: {short_desc}"))
            desc = call_tg('setMyDescription', {
                'description': (
                    'Birklik rasmiy Telegram-boti:\n'
                    '• Chegirmalar va katalog (rasmlar bilan)\n'
                    '• Buyurtma holati, to‘lov va PVZ kodi\n'
                    '• Faol promokodlar va tez qidiruv\n'
                    '• Saytga 1 bosishda kirish'
                ),
            })
            self.stdout.write(self.style.SUCCESS(f"setMyDescription: {desc}"))
            menu_btn = call_tg('setChatMenuButton', {
                'menu_button': {'type': 'commands'},
            })
            self.stdout.write(self.style.SUCCESS(f"setChatMenuButton: {menu_btn}"))
        except Exception as e:
            self.stdout.write(self.style.WARNING(f"profile metadata skipped: {type(e).__name__}"))
