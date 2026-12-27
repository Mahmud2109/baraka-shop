import json
import urllib.request
from django.core.management.base import BaseCommand, CommandError
from marketplace.services.telegram import get_bot_config


class Command(BaseCommand):
    help = 'Register Telegram webhook and bot commands for Birklik'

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
            'allowed_updates': ['message'],
        })
        self.stdout.write(self.style.SUCCESS(f"setWebhook: {res}"))

        cmds = call_tg('setMyCommands', {
            'commands': [
                {'command': 'start', 'description': 'Birklik botni ishga tushirish'},
                {'command': 'orders', 'description': 'Oxirgi buyurtmalarim'},
            ]
        })
        self.stdout.write(self.style.SUCCESS(f"setMyCommands: {cmds}"))
