from django.contrib.auth.models import User
from django.db import models


class UserProfile(models.Model):
    ROLE_CHOICES = [('user', 'User'), ('admin', 'Admin')]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    phone = models.CharField(max_length=20, unique=True)
    surname = models.CharField(max_length=80, blank=True, default='')
    role = models.CharField(max_length=16, choices=ROLE_CHOICES, default='user')
    gender = models.CharField(max_length=20, blank=True, default='')
    birthdate = models.CharField(max_length=20, blank=True, default='')
    bonus = models.BigIntegerField(default=0)
    city = models.CharField(max_length=60, default='Ташкент')
    addresses = models.JSONField(default=list, blank=True)
    wishlist = models.JSONField(default=list, blank=True)
    subscriptions = models.JSONField(default=list, blank=True)
    cart = models.JSONField(default=list, blank=True)
    recent = models.JSONField(default=list, blank=True)
    compare = models.JSONField(default=list, blank=True)
    notifications = models.JSONField(default=list, blank=True)
    telegram_id = models.BigIntegerField(null=True, blank=True, unique=True)
    telegram_chat_id = models.BigIntegerField(null=True, blank=True)
    telegram_username = models.CharField(max_length=80, blank=True, default='')

    def __str__(self):
        return f"{self.user.username} ({self.role})"


class TelegramAuthSession(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('consumed', 'Consumed'),
    ]

    code = models.CharField(max_length=48, primary_key=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='tg_auth_sessions')
    link_user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='tg_link_sessions')
    token_key = models.CharField(max_length=64, blank=True, default='')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()


class TelegramBotVisitor(models.Model):
    tg_id = models.BigIntegerField(primary_key=True)
    chat_id = models.BigIntegerField()
    first_name = models.CharField(max_length=100, blank=True, default='')
    last_name = models.CharField(max_length=100, blank=True, default='')
    username = models.CharField(max_length=100, blank=True, default='')
    interactions = models.IntegerField(default=1)
    last_action = models.CharField(max_length=120, blank=True, default='')
    first_seen = models.DateTimeField(auto_now_add=True)
    last_seen = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-last_seen']

    def __str__(self):
        return f"{self.first_name or self.tg_id} (@{self.username or '-'})"


class Seller(models.Model):
    id = models.CharField(max_length=40, primary_key=True)
    owner = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='shop')
    name = models.CharField(max_length=100)
    desc = models.CharField(max_length=240, blank=True, default='')
    logo = models.CharField(max_length=10, blank=True, default='BS')
    banner = models.CharField(max_length=160, default='linear-gradient(135deg,#121316,#6D28D9)')
    rating = models.FloatField(default=5.0)
    orders = models.IntegerField(default=0)
    subs = models.IntegerField(default=0)
    since = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Product(models.Model):
    id = models.CharField(max_length=40, primary_key=True)
    seller = models.ForeignKey(Seller, on_delete=models.CASCADE, related_name='products')
    name = models.CharField(max_length=140)
    desc = models.CharField(max_length=240, blank=True, default='')
    cat = models.CharField(max_length=60)
    subcat = models.CharField(max_length=60, blank=True, default='Общее')
    price = models.BigIntegerField()
    old_price = models.BigIntegerField(null=True, blank=True)
    rating = models.FloatField(default=5.0)
    reviews_count = models.IntegerField(default=0)
    img = models.TextField(blank=True, default='')
    imgs = models.JSONField(default=list, blank=True)
    bg = models.CharField(max_length=20, default='#F1F5F9')
    badge = models.CharField(max_length=30, null=True, blank=True)
    stock = models.IntegerField(default=15)
    variants = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class PromoCode(models.Model):
    TYPE_CHOICES = [('percent', 'Percent'), ('fixed', 'Fixed')]

    code = models.CharField(max_length=24, primary_key=True)
    promo_type = models.CharField(max_length=16, choices=TYPE_CHOICES, default='percent')
    value = models.BigIntegerField()
    min_order = models.BigIntegerField(default=0)
    new_only = models.BooleanField(default=False)
    active = models.BooleanField(default=True)
    desc = models.CharField(max_length=200, blank=True, default='')

    def __str__(self):
        return self.code


class Order(models.Model):
    STATUS_CHOICES = [
        ('processing', 'В обработке'),
        ('shipping', 'В пути'),
        ('delivered', 'Доставлен'),
        ('cancelled', 'Отменён'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    pickup_code = models.CharField(max_length=12, blank=True, default='')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='orders')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='processing')
    subtotal = models.BigIntegerField(default=0)
    discount = models.BigIntegerField(default=0)
    bonus_used = models.BigIntegerField(default=0)
    earned_bonus = models.BigIntegerField(default=0)
    delivery_fee = models.BigIntegerField(default=0)
    delivery_type = models.CharField(max_length=20, default='pvz')
    city = models.CharField(max_length=60, default='Ташкент')
    pickup_point = models.CharField(max_length=180, blank=True, default='')
    payment_method = models.CharField(max_length=20, default='card')
    payment_status = models.CharField(max_length=20, default='pending')
    total = models.BigIntegerField(default=0)
    promo_code = models.CharField(max_length=24, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    seller = models.ForeignKey(Seller, on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=140)
    price = models.BigIntegerField()
    qty = models.IntegerField(default=1)
    variant = models.CharField(max_length=120, blank=True, default='')


class Review(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    author = models.CharField(max_length=80)
    stars = models.IntegerField(default=5)
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


class Question(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='questions')
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    author = models.CharField(max_length=80)
    text = models.TextField()
    answer_author = models.CharField(max_length=80, blank=True, default='')
    answer_text = models.TextField(blank=True, default='')
    answer_date = models.CharField(max_length=40, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
