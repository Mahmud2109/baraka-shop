from rest_framework import serializers
from .models import Order, Product, PromoCode, Question, Review, Seller, UserProfile


def serialize_user(user):
    profile, _ = UserProfile.objects.get_or_create(
        user=user, defaults={'phone': user.username}
    )
    shop_obj = getattr(user, 'shop', None)
    shop_data = None
    if shop_obj:
        shop_data = {
            'id': shop_obj.id,
            'name': shop_obj.name,
            'desc': shop_obj.desc,
            'logo': shop_obj.logo,
        }
    return {
        'id': str(user.id),
        'name': user.first_name or user.username,
        'surname': profile.surname,
        'phone': profile.phone,
        'email': user.email,
        'role': 'admin' if (user.is_staff or profile.role == 'admin') else 'user',
        'gender': profile.gender,
        'birthdate': profile.birthdate,
        'createdAt': int(user.date_joined.timestamp() * 1000),
        'shop': shop_data,
        'addresses': profile.addresses or [],
        'wishlist': profile.wishlist or [],
        'subscriptions': profile.subscriptions or [],
        'bonus': profile.bonus,
        'notifications': profile.notifications or [],
        'cart': profile.cart or [],
        'recent': profile.recent or [],
        'compare': profile.compare or [],
        'city': profile.city,
        'telegramConnected': bool(profile.telegram_id and profile.telegram_chat_id),
        'telegramUsername': profile.telegram_username,
    }


class SellerSerializer(serializers.ModelSerializer):
    since = serializers.DateTimeField(format='%Y-%m-%dT%H:%M:%SZ', read_only=True)

    class Meta:
        model = Seller
        fields = ['id', 'name', 'desc', 'logo', 'banner', 'rating', 'orders', 'subs', 'since']


class ProductSerializer(serializers.ModelSerializer):
    sellerId = serializers.CharField(source='seller_id', read_only=True)
    oldPrice = serializers.IntegerField(source='old_price', allow_null=True, required=False)
    reviews = serializers.IntegerField(source='reviews_count', read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'desc', 'cat', 'subcat', 'price', 'oldPrice',
            'rating', 'reviews', 'img', 'imgs', 'bg', 'sellerId', 'badge', 'stock', 'variants',
        ]


class PromoSerializer(serializers.ModelSerializer):
    type = serializers.CharField(source='promo_type')
    minOrder = serializers.IntegerField(source='min_order')
    newOnly = serializers.BooleanField(source='new_only')

    class Meta:
        model = PromoCode
        fields = ['code', 'type', 'value', 'minOrder', 'newOnly', 'active', 'desc']


class OrderSerializer(serializers.ModelSerializer):
    pickupCode = serializers.CharField(source='pickup_code')
    userId = serializers.CharField(source='user_id')
    userEmail = serializers.CharField(source='user.email', read_only=True)
    userName = serializers.SerializerMethodField()
    date = serializers.DateTimeField(source='created_at', format='%Y-%m-%dT%H:%M:%SZ')
    bonusUsed = serializers.IntegerField(source='bonus_used')
    earnedBonus = serializers.IntegerField(source='earned_bonus')
    deliveryFee = serializers.IntegerField(source='delivery_fee')
    deliveryType = serializers.CharField(source='delivery_type')
    pickupPoint = serializers.CharField(source='pickup_point')
    paymentMethod = serializers.CharField(source='payment_method')
    paymentStatus = serializers.CharField(source='payment_status')
    promoCode = serializers.CharField(source='promo_code', allow_null=True)
    items = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'pickupCode', 'userId', 'userEmail', 'userName', 'date', 'status', 'items',
            'subtotal', 'discount', 'bonusUsed', 'earnedBonus', 'deliveryFee',
            'deliveryType', 'city', 'pickupPoint', 'paymentMethod', 'paymentStatus', 'total', 'promoCode',
        ]

    def get_userName(self, obj):
        return obj.user.first_name or obj.user.username

    def get_items(self, obj):
        return [
            {
                'id': it.product_id or '',
                'name': it.name,
                'price': it.price,
                'qty': it.qty,
                'sellerId': it.seller_id or '',
                'variant': it.variant,
            }
            for it in obj.items.all()
        ]


class ReviewSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source='created_at', format='%d.%m.%Y')

    class Meta:
        model = Review
        fields = ['id', 'author', 'stars', 'text', 'date']


class QuestionSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source='created_at', format='%d.%m.%Y')
    answer = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = ['id', 'author', 'text', 'date', 'answer']

    def get_answer(self, obj):
        if not obj.answer_text:
            return None
        return {'author': obj.answer_author, 'text': obj.answer_text, 'date': obj.answer_date}
