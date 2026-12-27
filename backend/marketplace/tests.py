import base64
import io
import tempfile

from django.contrib.auth.models import User
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from .models import Order, Product, PromoCode, Seller, UserProfile


class ZilqaAPITests(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.admin_user = User.objects.create_superuser('admin_test', 'admin@test.uz', 'Admin2026!')
        self.admin_user.first_name = 'Admin'
        self.admin_user.save()
        UserProfile.objects.create(user=self.admin_user, phone='+998900000001', surname='Root', role='admin')

        self.buyer = User.objects.create_user('+998901112233', 'buyer@test.uz', 'Buyer2026!', first_name='Ali')
        self.buyer_profile = UserProfile.objects.create(
            user=self.buyer, phone='+998901112233', surname='Karimov', bonus=200000
        )

        self.seller_user = User.objects.create_user('+998902223344', 'seller@test.uz', 'Seller2026!', first_name='Vali')
        UserProfile.objects.create(user=self.seller_user, phone='+998902223344', surname='Shopov')
        self.seller = Seller.objects.create(id='s_test', owner=self.seller_user, name='TestShop', orders=0, subs=0)

        self.product = Product.objects.create(
            id='p_test',
            seller=self.seller,
            name='Test Phone',
            cat='Электроника',
            subcat='Смартфоны',
            price=400000,
            old_price=500000,
            rating=5.0,
            reviews_count=1,
            stock=5,
        )

        self.promo_pct = PromoCode.objects.create(
            code='TEST10', promo_type='percent', value=10, min_order=0, active=True, desc='10% off'
        )
        self.promo_min = PromoCode.objects.create(
            code='BIG500', promo_type='fixed', value=50000, min_order=500000, active=True, desc='50k off from 500k'
        )

    def _auth(self, user):
        self.client.force_authenticate(user=user)

    def test_register_normalizes_phone_and_rejects_duplicates(self):
        res = self.client.post('/api/auth/register', {
            'name': 'Diyor',
            'surname': 'Test',
            'phone': '+998 90 999 88 77',
            'email': 'diyor@test.uz',
            'password': 'Password1',
        }, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data['user']['phone'], '+998909998877')

        dup = self.client.post('/api/auth/register', {
            'name': 'Diyor2',
            'surname': 'Test',
            'phone': '+998909998877',
            'email': 'diyor2@test.uz',
            'password': 'Password1',
        }, format='json')
        self.assertEqual(dup.status_code, 409)

    def test_profile_update_validates_email_and_phone(self):
        self._auth(self.buyer)
        bad_email = self.client.put('/api/auth/profile', {'email': 'not-an-email'}, format='json')
        self.assertEqual(bad_email.status_code, 400)

        dup_phone = self.client.put('/api/auth/profile', {'phone': '+998902223344'}, format='json')
        self.assertEqual(dup_phone.status_code, 409)

        ok = self.client.put('/api/auth/profile', {'name': 'Ali Updated'}, format='json')
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(ok.data['user']['name'], 'Ali Updated')

    def test_product_detail_get_and_bad_create_inputs(self):
        res = self.client.get(f'/api/products/{self.product.id}')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['product']['name'], 'Test Phone')
        self.assertEqual(res.data['seller']['id'], 's_test')
        self.assertIn('reviews', res.data)
        self.assertIn('questions', res.data)

        self._auth(self.seller_user)
        bad = self.client.post('/api/products', {
            'name': 'Bad', 'cat': 'Электроника', 'price': 1000, 'stock': 'abc',
        }, format='json')
        self.assertEqual(bad.status_code, 400)

    def test_order_flow_stock_promo_bonus_and_cancel_restore(self):
        self._auth(self.buyer)

        # Insufficient stock
        over = self.client.post('/api/orders', {
            'items': [{'id': self.product.id, 'qty': 10}],
        }, format='json')
        self.assertEqual(over.status_code, 400)

        # Promo below min_order
        bad_promo = self.client.post('/api/orders', {
            'items': [{'id': self.product.id, 'qty': 1}],
            'promoCode': 'BIG500',
        }, format='json')
        self.assertEqual(bad_promo.status_code, 400)

        # Valid order: subtotal 400000, TEST10 discount 40000 -> 360000
        # bonus capped at 50% of 360000 = 180000, courier fee 25000 -> total 205000
        # earned_bonus = round(205000 * 0.02) = 4100
        res = self.client.post('/api/orders', {
            'items': [{'id': self.product.id, 'qty': 1}],
            'promoCode': 'TEST10',
            'deliveryType': 'courier',
            'city': 'Ташкент',
            'pickupPoint': 'ул. Тест, 1',
            'paymentMethod': 'cash',
            'useBonus': True,
        }, format='json')
        self.assertEqual(res.status_code, 201)
        order = res.data['order']
        self.assertEqual(order['subtotal'], 400000)
        self.assertEqual(order['discount'], 40000)
        self.assertEqual(order['bonusUsed'], 180000)
        self.assertEqual(order['deliveryFee'], 25000)
        self.assertEqual(order['total'], 205000)
        self.assertEqual(order['earnedBonus'], 4100)
        self.assertEqual(order['paymentMethod'], 'cash')

        self.product.refresh_from_db()
        self.seller.refresh_from_db()
        self.buyer_profile.refresh_from_db()
        self.assertEqual(self.product.stock, 4)
        self.assertEqual(self.seller.orders, 1)
        self.assertEqual(self.buyer_profile.bonus, 200000 - 180000 + 4100)

        # Cancel restores stock, seller orders, and bonus
        cancel = self.client.post(f"/api/orders/{order['id']}/cancel")
        self.assertEqual(cancel.status_code, 200)
        self.product.refresh_from_db()
        self.seller.refresh_from_db()
        self.buyer_profile.refresh_from_db()
        self.assertEqual(self.product.stock, 5)
        self.assertEqual(self.seller.orders, 0)
        self.assertEqual(self.buyer_profile.bonus, 200000)

        # Seller cannot change status of cancelled order
        self._auth(self.seller_user)
        upd = self.client.post(f"/api/seller/orders/{order['id']}/status", {'status': 'shipping'}, format='json')
        self.assertEqual(upd.status_code, 400)

    def test_review_updates_product_rating_and_count(self):
        self._auth(self.buyer)
        res = self.client.post('/api/reviews', {
            'productId': self.product.id, 'stars': 3, 'text': 'Нормальный товар',
        }, format='json')
        self.assertEqual(res.status_code, 201)
        self.product.refresh_from_db()
        # (5.0 * 1 + 3) / 2 = 4.0
        self.assertEqual(self.product.reviews_count, 2)
        self.assertEqual(self.product.rating, 4.0)

    def test_question_answer_requires_product_seller_or_admin(self):
        self._auth(self.buyer)
        q_res = self.client.post('/api/questions', {
            'productId': self.product.id, 'text': 'Есть гарантия?',
        }, format='json')
        self.assertEqual(q_res.status_code, 201)
        q_id = q_res.data['question']['id']

        # Random buyer forbidden
        forbid = self.client.post(f'/api/questions/{q_id}/answer', {'text': 'Fake answer'}, format='json')
        self.assertEqual(forbid.status_code, 403)

        # Product owner allowed
        self._auth(self.seller_user)
        ok = self.client.post(f'/api/questions/{q_id}/answer', {'text': 'Да, 1 год'}, format='json')
        self.assertEqual(ok.status_code, 200)
        self.assertEqual(ok.data['question']['answer']['author'], 'TestShop')

    def test_upload_validates_image_bytes(self):
        self._auth(self.seller_user)
        with tempfile.TemporaryDirectory() as tmp_media:
            with override_settings(MEDIA_ROOT=tmp_media):
                fake = base64.b64encode(b'not-a-real-png').decode()
                bad = self.client.post('/api/upload', {'dataUrl': f'data:image/png;base64,{fake}'}, format='json')
                self.assertEqual(bad.status_code, 400)

                buf = io.BytesIO()
                Image.new('RGB', (8, 8), color=(100, 50, 200)).save(buf, format='PNG')
                good_b64 = base64.b64encode(buf.getvalue()).decode()
                ok = self.client.post('/api/upload', {'dataUrl': f'data:image/png;base64,{good_b64}'}, format='json')
                self.assertEqual(ok.status_code, 201)
                self.assertTrue(ok.data['url'].startswith('/media/uploads/'))

    def test_admin_promo_validation_and_overview(self):
        self._auth(self.admin_user)
        bad_pct = self.client.post('/api/admin/promos', {
            'code': 'OVER100', 'type': 'percent', 'value': 150, 'minOrder': 0,
        }, format='json')
        self.assertEqual(bad_pct.status_code, 400)

        ov = self.client.get('/api/admin/overview')
        self.assertEqual(ov.status_code, 200)
        self.assertEqual(ov.data['stats']['productsCount'], 1)
        self.assertEqual(ov.data['stats']['usersCount'], 3)

        # Cannot demote Django superuser
        demote = self.client.post(f'/api/admin/users/{self.buyer.id}/role', {'role': 'admin'}, format='json')
        self.assertEqual(demote.status_code, 200)
        self.assertEqual(demote.data['user']['role'], 'admin')

    def test_seller_me_endpoint(self):
        self._auth(self.seller_user)
        res = self.client.get('/api/seller/me')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['seller']['id'], 's_test')
        self.assertEqual(len(res.data['products']), 1)

        self._auth(self.buyer)
        empty = self.client.get('/api/seller/me')
        self.assertEqual(empty.status_code, 200)
        self.assertIsNone(empty.data['seller'])

    def test_dynamic_sitemap_includes_products_and_sellers(self):
        res = self.client.get('/api/sitemap.xml')
        self.assertEqual(res.status_code, 200)
        body = res.content.decode('utf-8')
        self.assertIn('https://birklik.uz/product/p_test', body)
        self.assertIn('https://birklik.uz/seller/s_test', body)

    def test_variant_price_sandbox_pay_and_alert(self):
        self.product.variants = [
            {'label': '256 GB', 'priceDelta': 0, 'stock': 2},
            {'label': '512 GB', 'priceDelta': 50000, 'stock': 2},
        ]
        self.product.save(update_fields=['variants'])

        self._auth(self.buyer)
        ord_res = self.client.post('/api/orders', {
            'items': [{'id': 'p_test', 'qty': 1, 'variant': '512 GB'}],
            'deliveryType': 'pvz',
            'city': 'Ташкент',
            'pickupPoint': 'ПВЗ Юнусабад',
            'paymentMethod': 'card',
        }, format='json')
        self.assertEqual(ord_res.status_code, 201)
        order = ord_res.data['order']
        self.assertEqual(order['subtotal'], self.product.price + 50000)
        self.assertEqual(order['paymentStatus'], 'pending')

        pay_res = self.client.post(f"/api/orders/{order['id']}/pay", {'provider': 'payme'}, format='json')
        self.assertEqual(pay_res.status_code, 200)
        self.assertEqual(pay_res.data['order']['paymentStatus'], 'paid')

        alert_res = self.client.post('/api/products/p_test/alert', {'kind': 'price', 'contact': 'buyer@zilqa.uz'}, format='json')
        self.assertEqual(alert_res.status_code, 200)
        self.assertTrue(alert_res.data['ok'])

    def test_telegram_deep_link_login_and_widget_hmac(self):
        import hashlib, hmac, time
        env = {
            'TELEGRAM_BOT_TOKEN': '123456:TEST_TOKEN_ABC',
            'TELEGRAM_BOT_USERNAME': 'BirklikTestBot',
            'TELEGRAM_WEBHOOK_SECRET': 'sec_test_999',
        }
        with override_settings():
            import os
            old = {k: os.environ.get(k) for k in env}
            os.environ.update(env)
            try:
                cfg = self.client.get('/api/auth/telegram/config')
                self.assertEqual(cfg.status_code, 200)
                self.assertTrue(cfg.data['enabled'])
                self.assertEqual(cfg.data['botUsername'], 'BirklikTestBot')

                start = self.client.post('/api/auth/telegram/start', {'mode': 'login'}, format='json')
                self.assertEqual(start.status_code, 200)
                code = start.data['code']
                self.assertIn(f'start=login_{code}', start.data['deepLink'])

                # Reject wrong webhook secret
                bad_wh = self.client.post('/api/telegram/webhook/wrong', {'message': {}}, format='json')
                self.assertEqual(bad_wh.status_code, 403)

                # Valid webhook login
                wh = self.client.post(
                    '/api/telegram/webhook/sec_test_999',
                    {
                        'message': {
                            'chat': {'id': 777001},
                            'from': {'id': 777001, 'first_name': 'Sardor', 'username': 'sardor_tg'},
                            'text': f'/start login_{code}',
                        }
                    },
                    format='json',
                    HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN='sec_test_999',
                )
                self.assertEqual(wh.status_code, 200)

                st = self.client.get(f'/api/auth/telegram/status/{code}')
                self.assertEqual(st.status_code, 200)
                self.assertEqual(st.data['status'], 'verified')
                self.assertTrue(st.data['token'])
                self.assertTrue(st.data['user']['telegramConnected'])
                self.assertEqual(st.data['user']['telegramUsername'], 'sardor_tg')

                # One-time token consumed (cannot replay)
                st2 = self.client.get(f'/api/auth/telegram/status/{code}')
                self.assertEqual(st2.data['status'], 'consumed')
                self.assertNotIn('token', st2.data)

                # Official widget HMAC-SHA256 verification
                payload = {
                    'id': '777002',
                    'first_name': 'Malika',
                    'username': 'malika_uz',
                    'auth_date': str(int(time.time())),
                }
                dcs = '\n'.join(f'{k}={payload[k]}' for k in sorted(payload))
                secret_key = hashlib.sha256(env['TELEGRAM_BOT_TOKEN'].encode()).digest()
                payload['hash'] = hmac.new(secret_key, dcs.encode(), hashlib.sha256).hexdigest()

                w_ok = self.client.post('/api/auth/telegram/widget', payload, format='json')
                self.assertEqual(w_ok.status_code, 200)
                self.assertEqual(w_ok.data['user']['name'], 'Malika')

                bad_payload = dict(payload, hash='0' * 64)
                w_bad = self.client.post('/api/auth/telegram/widget', bad_payload, format='json')
                self.assertEqual(w_bad.status_code, 401)
            finally:
                for k, v in old.items():
                    if v is None:
                        os.environ.pop(k, None)
                    else:
                        os.environ[k] = v

    def test_telegram_rich_commands_and_callbacks(self):
        import os
        from unittest.mock import patch

        env = {
            'TELEGRAM_BOT_TOKEN': '123456:TEST_TOKEN_XYZ',
            'TELEGRAM_BOT_USERNAME': 'BirklikTestBot',
            'TELEGRAM_WEBHOOK_SECRET': 'sec_rich_123',
        }
        old = {k: os.environ.get(k) for k in env}
        os.environ.update(env)
        try:
            self.product.img = 'https://birklik.uz/images/test-phone.jpg'
            self.product.desc = 'Great flagship smartphone'
            self.product.save(update_fields=['img', 'desc'])

            with patch('marketplace.views_telegram.send_telegram_photo') as mock_photo, \
                 patch('marketplace.views_telegram.send_telegram_message') as mock_msg, \
                 patch('marketplace.views_telegram.edit_telegram_media_or_replace') as mock_edit, \
                 patch('marketplace.views_telegram.answer_callback_query') as mock_ack:

                # /start sends welcome banner photo + inline menu
                r = self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001, 'first_name': 'Aziz'}, 'text': '/start'}
                }, format='json')
                self.assertEqual(r.status_code, 200)
                self.assertTrue(mock_photo.called)
                self.assertIn('birklik-bot-welcome.png', mock_photo.call_args[0][1])

                # /deals sends product photo with discount %
                mock_photo.reset_mock()
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001}, 'text': '/deals'}
                }, format='json')
                self.assertTrue(mock_photo.called)
                self.assertIn('-20%', mock_photo.call_args[0][2])

                # /search finds product by query
                mock_photo.reset_mock()
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001}, 'text': '/search Phone'}
                }, format='json')
                self.assertTrue(mock_photo.called)
                self.assertIn('Test Phone', mock_photo.call_args[0][2])

                # Free text acts as search
                mock_photo.reset_mock()
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001}, 'text': 'flagship'}
                }, format='json')
                self.assertTrue(mock_photo.called)

                # /promos lists active promo code
                mock_photo.reset_mock()
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001}, 'text': '/promos'}
                }, format='json')
                self.assertIn('TEST10', mock_photo.call_args[0][2])

                # callback_query for catalog edits card in place
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'callback_query': {
                        'id': 'cb_1',
                        'data': 'catalog',
                        'from': {'id': 9001, 'first_name': 'Aziz'},
                        'message': {'message_id': 42, 'chat': {'id': 9001}},
                    }
                }, format='json')
                self.assertTrue(mock_ack.called)
                self.assertTrue(mock_edit.called)
                self.assertIn('Birklik katalogi', mock_edit.call_args[0][3])

                # /help sends help text
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001}, 'text': '/help'}
                }, format='json')
                self.assertTrue(mock_msg.called)
                self.assertIn('/deals', mock_msg.call_args[0][1])

                # Visitor tracking + admin-only /stats
                from .models import TelegramBotVisitor
                self.assertTrue(TelegramBotVisitor.objects.filter(tg_id=9001).exists())
                os.environ['TELEGRAM_CHAT_ID'] = '999999'

                mock_msg.reset_mock()
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 9001}, 'from': {'id': 9001, 'first_name': 'Aziz'}, 'text': '/stats'}
                }, format='json')
                self.assertIn('administrator', mock_msg.call_args[0][1])

                mock_msg.reset_mock()
                self.client.post('/api/telegram/webhook/sec_rich_123', {
                    'message': {'chat': {'id': 999999}, 'from': {'id': 999999, 'first_name': 'Admin'}, 'text': '/stats'}
                }, format='json')
                self.assertIn('Birklik Bot Statistikasi', mock_msg.call_args[0][1])
                self.assertIn('Aziz', mock_msg.call_args[0][1])
                os.environ.pop('TELEGRAM_CHAT_ID', None)
        finally:
            for k, v in old.items():
                if v is None:
                    os.environ.pop(k, None)
                else:
                    os.environ[k] = v

    def test_google_oauth_verification_and_account_creation(self):
        import os, time
        from unittest.mock import patch

        old = os.environ.get('GOOGLE_CLIENT_ID')
        try:
            # Disabled when env var is missing
            os.environ.pop('GOOGLE_CLIENT_ID', None)
            cfg_off = self.client.get('/api/auth/google/config')
            self.assertEqual(cfg_off.status_code, 200)
            self.assertFalse(cfg_off.data['enabled'])
            off_res = self.client.post('/api/auth/google', {'credential': 'abc'}, format='json')
            self.assertEqual(off_res.status_code, 503)

            os.environ['GOOGLE_CLIENT_ID'] = 'test-client.apps.googleusercontent.com'
            cfg_on = self.client.get('/api/auth/google/config')
            self.assertTrue(cfg_on.data['enabled'])

            # Valid Google token creates new account
            good_info = {
                'sub': '1029384756',
                'email': 'jasur.google@gmail.com',
                'first_name': 'Jasur',
                'last_name': 'Alimov',
            }
            with patch('marketplace.views_google.verify_google_id_token', return_value=(good_info, None)):
                res = self.client.post('/api/auth/google', {'credential': 'valid.jwt'}, format='json')
            self.assertEqual(res.status_code, 200)
            self.assertTrue(res.data['token'])
            self.assertEqual(res.data['user']['email'], 'jasur.google@gmail.com')
            self.assertEqual(res.data['user']['name'], 'Jasur')

            # Existing email logs in cleanly without duplicating user
            with patch('marketplace.views_google.verify_google_id_token', return_value=(good_info, None)):
                res2 = self.client.post('/api/auth/google', {'credential': 'valid.jwt'}, format='json')
            self.assertEqual(res2.status_code, 200)
            self.assertEqual(res2.data['user']['id'], res.data['user']['id'])

            # Wrong audience rejected via real verifier logic
            import io, json
            bad_token_body = json.dumps({
                'aud': 'other-app.apps.googleusercontent.com',
                'iss': 'https://accounts.google.com',
                'email_verified': 'true',
                'exp': str(int(time.time()) + 3600),
                'email': 'x@gmail.com',
                'sub': '999',
            }).encode('utf-8')
            class _FakeResp(io.BytesIO):
                def __enter__(self): return self
                def __exit__(self, *a): return False
            with patch('urllib.request.urlopen', return_value=_FakeResp(bad_token_body)):
                bad_res = self.client.post('/api/auth/google', {'credential': 'wrong.aud'}, format='json')
            self.assertEqual(bad_res.status_code, 401)
        finally:
            if old is None:
                os.environ.pop('GOOGLE_CLIENT_ID', None)
            else:
                os.environ['GOOGLE_CLIENT_ID'] = old

    def test_security_hardening_guards(self):
        from unittest.mock import patch

        # 1. Health endpoint does not leak user/order counts
        h = self.client.get('/api/health')
        self.assertEqual(h.status_code, 200)
        self.assertNotIn('users', h.data)
        self.assertNotIn('orders', h.data)

        # 2. Protected endpoints reject anonymous & non-admin callers
        self.assertEqual(self.client.get('/api/orders').status_code, 401)
        self.assertEqual(self.client.get('/api/auth/me').status_code, 401)
        self.assertEqual(self.client.post('/api/upload', {}, format='json').status_code, 401)
        self._auth(self.buyer)
        self.assertEqual(self.client.get('/api/admin/overview').status_code, 403)

        # 3. Duplicate product IDs in one order cannot bypass stock limit
        dup_ord = self.client.post('/api/orders', {
            'items': [
                {'id': self.product.id, 'qty': 3},
                {'id': self.product.id, 'qty': 3},
            ],
        }, format='json')
        self.assertEqual(dup_ord.status_code, 400)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

        # 4. Telegram HTML escaping prevents HTML injection via pickup point / buyer name
        self.buyer.first_name = '<script>evil</script>'
        self.buyer.save(update_fields=['first_name'])
        with patch('marketplace.views.notify_admin') as m_adm, \
             patch('marketplace.views.notify_user') as m_usr:
            ok_ord = self.client.post('/api/orders', {
                'items': [{'id': self.product.id, 'qty': 1}],
                'pickupPoint': '<a href="https://evil.example">Click</a>',
                'paymentMethod': 'card',
            }, format='json')
            self.assertEqual(ok_ord.status_code, 201)
            adm_text = m_adm.call_args[0][0]
            self.assertNotIn('<script>', adm_text)
            self.assertNotIn('<a href=', adm_text)
            self.assertIn('&lt;script&gt;', adm_text)

            # 5. Double payment rejected
            oid = ok_ord.data['order']['id']
            self.assertEqual(self.client.post(f'/api/orders/{oid}/pay', {'provider': 'payme'}, format='json').status_code, 200)
            self.assertEqual(self.client.post(f'/api/orders/{oid}/pay', {'provider': 'payme'}, format='json').status_code, 400)

        # 6. Auth brute-force throttling triggers 429
        self.client.force_authenticate(user=None)
        statuses = [
            self.client.post('/api/auth/login', {'login': 'no@user.uz', 'password': 'wrong'}, format='json').status_code
            for _ in range(17)
        ]
        self.assertIn(429, statuses)
