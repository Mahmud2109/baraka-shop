from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from marketplace.models import Product, PromoCode, Seller, UserProfile


class Command(BaseCommand):
    help = 'Seed Birklik marketplace initial sellers, products, promos, and admin account'

    def handle(self, *args, **options):
        sellers_data = [
            ('s1', 'TechWorld', 'Официальный магазин электроники', 'TW', 'linear-gradient(135deg,#0D2B22,#14644B)', 4.9, 15420, 3240),
            ('s2', 'FashionHub', 'Модная одежда и обувь', 'FH', 'linear-gradient(135deg,#1C2521,#3F5B50)', 4.7, 8930, 1850),
            ('s3', 'BeautyZone', 'Косметика и уход', 'BZ', 'linear-gradient(135deg,#3A2128,#6E3A46)', 4.8, 5620, 920),
            ('s4', 'HomeKing', 'Товары для дома', 'HK', 'linear-gradient(135deg,#064E3B,#0F5C44)', 4.9, 12300, 4100),
            ('s5', 'SportPro', 'Спортивные товары', 'SP', 'linear-gradient(135deg,#1B3242,#285069)', 4.6, 3800, 650),
        ]
        for sid, name, desc, logo, banner, rating, orders, subs in sellers_data:
            Seller.objects.update_or_create(
                id=sid,
                defaults={'name': name, 'desc': desc, 'logo': logo, 'banner': banner, 'rating': rating, 'orders': orders, 'subs': subs},
            )

        products_data = [
            ('p1', 'Samsung Galaxy S24 Ultra', 'Электроника', 'Смартфоны', 12999000, 14500000, 4.9, 2341, 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=700&q=80', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=700&q=80', 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=700&q=80'], 's1', 'Хит', 14),
            ('p2', 'Apple iPhone 15 Pro Max', 'Электроника', 'Смартфоны', 17499000, 19000000, 4.8, 1890, 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=700&q=80', 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=700&q=80'], 's1', 'Новинка', 12),
            ('p3', 'Sony WH-1000XM5 Наушники', 'Электроника', 'Аудио', 3499000, 4200000, 4.9, 987, 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=700&q=80', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80'], 's1', 'Sale', 18),
            ('p4', 'MacBook Air M3 13"', 'Электроника', 'Ноутбуки', 16999000, 18500000, 4.9, 654, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80', 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=700&q=80'], 's1', None, 9),
            ('p5', 'iPad Pro 12.9 M4', 'Электроника', 'Планшеты', 11200000, 12000000, 4.8, 432, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=700&q=80'], 's1', None, 12),
            ('p6', 'Samsung 4K QLED 65"', 'Электроника', 'Телевизоры', 8750000, 9999000, 4.7, 321, 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=700&q=80'], 's1', 'Sale', 8),
            ('p7', 'DJI Mini 4 Pro Дрон', 'Электроника', 'Дроны', 5499000, 5999000, 4.8, 210, 'https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?auto=format&fit=crop&w=700&q=80'], 's1', None, 6),
            ('p8', 'Canon EOS R50 Камера', 'Электроника', 'Камеры', 6200000, 7100000, 4.7, 178, 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=700&q=80'], 's1', None, 9),
            ('p9', 'Мужская куртка зимняя Premium', 'Одежда', 'Мужская одежда', 890000, 1200000, 4.6, 543, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=700&q=80'], 's2', 'Sale', 18),
            ('p10', 'Женское платье "Нилуфар"', 'Одежда', 'Женская одежда', 450000, 600000, 4.8, 892, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=700&q=80'], 's2', 'Хит', 22),
            ('p11', 'Кроссовки Nike Air Max 270', 'Одежда', 'Обувь', 1250000, 1500000, 4.7, 1240, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80'], 's2', None, 15),
            ('p12', 'Детский костюм хлопок 3-4 года', 'Одежда', 'Детская одежда', 280000, 350000, 4.9, 376, 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=700&q=80'], 's2', None, 25),
            ('p13', 'Набор косметики Laneige', 'Красота', 'Уход за кожей', 650000, 800000, 4.9, 1120, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=700&q=80'], 's3', 'Хит', 14),
            ('p14', 'Парфюм Chanel Chance 100ml', 'Красота', 'Парфюмерия', 2100000, 2500000, 4.8, 654, 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=700&q=80'], 's3', None, 11),
            ('p15', 'Диван угловой "Комфорт"', 'Дом', 'Мебель', 5600000, 6500000, 4.7, 234, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=700&q=80'], 's4', None, 5),
            ('p16', 'Робот-пылесос Xiaomi S10+', 'Дом', 'Техника для дома', 2800000, 3200000, 4.8, 567, 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=700&q=80'], 's4', 'Новинка', 9),
            ('p17', 'Постельный набор премиум 2-сп', 'Дом', 'Текстиль', 380000, 490000, 4.6, 890, 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=700&q=80'], 's4', None, 30),
            ('p18', 'Кастрюля набор Tefal 7 пр.', 'Дом', 'Кухонная утварь', 920000, 1100000, 4.9, 432, 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=700&q=80'], 's4', 'Хит', 16),
            ('p19', 'Беговая дорожка ProSport T500', 'Спорт', 'Кардио', 4500000, 5200000, 4.6, 189, 'https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1576678927484-cc907957088c?auto=format&fit=crop&w=700&q=80'], 's5', None, 6),
            ('p20', 'Гантели разборные 2×20кг', 'Спорт', 'Силовой', 750000, 900000, 4.7, 345, 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80', ['https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=700&q=80'], 's5', 'Sale', 19),
        ]
        descriptions = {
            'p1': 'Флагман 6.8" AMOLED, титановый корпус, камера 200 МП и стилус S Pen.',
            'p2': 'Титановый Pro Max с чипом A17 Pro, камерой 5x zoom и USB-C.',
            'p3': 'Лучшее шумоподавление, до 30 часов работы и кристальный звук.',
            'p4': 'Тонкий ноутбук на чипе M3, экран Liquid Retina и 18 часов батареи.',
            'p5': 'Мощный планшет с OLED-дисплеем Ultra Retina XDR для работы и творчества.',
            'p6': 'Яркий QLED-телевизор 4K UHD с технологией Quantum HDR и Smart TV.',
            'p7': 'Компактный дрон 4K/60fps с всенаправленными датчиками препятствий.',
            'p8': 'Беззеркальная камера 24.2 МП, быстрый автофокус и съёмка 4K видео.',
            'p9': 'Тёплая ветрозащитная куртка с утеплителем и водоотталкивающей тканью.',
            'p10': 'Лёгкое элегантное платье премиального кроя из дышащей ткани.',
            'p11': 'Культовые кроссовки с амортизацией Air Max для комфорта на весь день.',
            'p12': 'Мягкий дышащий костюм из 100% хлопка для активных прогулок.',
            'p13': 'Увлажняющий набор ухода для сияющей и мягкой кожи каждый день.',
            'p14': 'Оригинальный свежий цветочно-фруктовый аромат стойкостью на весь день.',
            'p15': 'Просторный угловой диван с мягкой обивкой и ящиком для хранения.',
            'p16': 'Умная влажная и сухая уборка, лидар-навигация и автоочистка.',
            'p17': 'Нежное сатиновое постельное бельё из натурального хлопка.',
            'p18': 'Прочная посуда с антипригарным покрытием для любых плит.',
            'p19': 'Складная домашняя дорожка до 16 км/ч с амортизацией и LED-экраном.',
            'p20': 'Надёжные наборные гантели с прорезиненными дисками для дома.',
        }
        variants_map = {
            'p1': [
                {'label': '256 GB · Titanium', 'priceDelta': 0, 'stock': 6},
                {'label': '512 GB · Titanium', 'priceDelta': 1500000, 'stock': 5},
                {'label': '1 TB · Black', 'priceDelta': 3200000, 'stock': 3},
            ],
            'p2': [
                {'label': '256 GB · Natural', 'priceDelta': 0, 'stock': 5},
                {'label': '512 GB · Blue', 'priceDelta': 1800000, 'stock': 4},
                {'label': '1 TB · Black', 'priceDelta': 3500000, 'stock': 3},
            ],
            'p3': [
                {'label': 'Black', 'priceDelta': 0, 'stock': 10},
                {'label': 'Silver', 'priceDelta': 100000, 'stock': 8},
            ],
            'p4': [
                {'label': '8/256 GB · Midnight', 'priceDelta': 0, 'stock': 5},
                {'label': '16/512 GB · Starlight', 'priceDelta': 2800000, 'stock': 4},
            ],
            'p9': [
                {'label': 'M · Graphite', 'priceDelta': 0, 'stock': 6},
                {'label': 'L · Graphite', 'priceDelta': 0, 'stock': 7},
                {'label': 'XL · Black', 'priceDelta': 0, 'stock': 5},
            ],
            'p10': [
                {'label': 'S · Ruby', 'priceDelta': 0, 'stock': 7},
                {'label': 'M · Ruby', 'priceDelta': 0, 'stock': 8},
                {'label': 'L · Emerald', 'priceDelta': 0, 'stock': 7},
            ],
            'p11': [
                {'label': '40 EU · Red', 'priceDelta': 0, 'stock': 4},
                {'label': '41 EU · Red', 'priceDelta': 0, 'stock': 5},
                {'label': '42 EU · Red', 'priceDelta': 0, 'stock': 3},
                {'label': '43 EU · Black', 'priceDelta': 0, 'stock': 3},
            ],
            'p12': [
                {'label': '3 года', 'priceDelta': 0, 'stock': 12},
                {'label': '4 года', 'priceDelta': 0, 'stock': 13},
            ],
            'p14': [
                {'label': '50 ml', 'priceDelta': -450000, 'stock': 6},
                {'label': '100 ml', 'priceDelta': 0, 'stock': 5},
            ],
            'p17': [
                {'label': '1.5-сп · Snow', 'priceDelta': -80000, 'stock': 15},
                {'label': '2-сп · Ivory', 'priceDelta': 0, 'stock': 15},
            ],
        }
        for pid, name, cat, subcat, price, old_p, rating, rev, img, imgs, sid, badge, stock in products_data:
            Product.objects.update_or_create(
                id=pid,
                defaults={
                    'name': name, 'desc': descriptions.get(pid, ''), 'cat': cat, 'subcat': subcat, 'price': price, 'old_price': old_p,
                    'rating': rating, 'reviews_count': rev, 'img': img, 'imgs': imgs,
                    'seller_id': sid, 'badge': badge, 'stock': stock, 'variants': variants_map.get(pid, []),
                },
            )

        # Clean up legacy promo codes if present
        PromoCode.objects.filter(code__in=('UZUM10', 'FIRST', 'ZILQA10')).delete()
        promos = [
            ('BIRKLIK10', 'percent', 10, 0, False, 'Скидка 10% на всю корзину'),
            ('SALE50', 'fixed', 50000, 500000, False, 'Скидка 50 000 сум при заказе от 500 000 сум'),
            ('WELCOME15', 'percent', 15, 0, True, 'Скидка 15% для нового аккаунта'),
        ]
        for code, ptype, val, min_ord, new_only, desc in promos:
            PromoCode.objects.update_or_create(
                code=code, defaults={'promo_type': ptype, 'value': val, 'min_order': min_ord, 'new_only': new_only, 'active': True, 'desc': desc}
            )

        # Migrate old admin email if it exists, otherwise create fresh
        old_adm = User.objects.filter(email__in=('admin@barakashop.uz', 'admin@zilqa.uz')).first()
        if old_adm:
            old_adm.email = 'admin@birklik.uz'
            old_adm.first_name = 'Админ'
            old_adm.save()
            prof = getattr(old_adm, 'profile', None)
            if prof:
                prof.surname = 'Birklik'
                prof.save(update_fields=['surname'])
        elif not User.objects.filter(email='admin@birklik.uz').exists():
            adm = User.objects.create_superuser('admin', 'admin@birklik.uz', 'Admin2026!')
            adm.first_name = 'Админ'
            adm.save()
            UserProfile.objects.create(user=adm, phone='+998900000000', surname='Birklik', role='admin')

        self.stdout.write(self.style.SUCCESS('Birklik database seeded successfully!'))
