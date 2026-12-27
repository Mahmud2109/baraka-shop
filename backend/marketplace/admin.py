from django.contrib import admin
from .models import Order, OrderItem, Product, PromoCode, Question, Review, Seller, TelegramAuthSession, TelegramBotVisitor, UserProfile


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'phone', 'role', 'city', 'bonus')
    search_fields = ('user__username', 'user__email', 'phone')
    list_filter = ('role', 'city')


@admin.register(Seller)
class SellerAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'owner', 'rating', 'orders', 'subs')
    search_fields = ('name', 'id')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'cat', 'subcat', 'price', 'stock', 'rating', 'seller', 'badge')
    search_fields = ('name', 'id')
    list_filter = ('cat', 'badge')


@admin.register(PromoCode)
class PromoCodeAdmin(admin.ModelAdmin):
    list_display = ('code', 'promo_type', 'value', 'min_order', 'new_only', 'active')
    list_filter = ('promo_type', 'active', 'new_only')


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'status', 'total', 'city', 'payment_method', 'created_at')
    list_filter = ('status', 'delivery_type', 'payment_method')
    search_fields = ('id', 'user__email', 'pickup_code')
    inlines = [OrderItemInline]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('id', 'product', 'author', 'stars', 'created_at')
    list_filter = ('stars',)


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('id', 'product', 'author', 'answer_author', 'created_at')


@admin.register(TelegramBotVisitor)
class TelegramBotVisitorAdmin(admin.ModelAdmin):
    list_display = ('tg_id', 'first_name', 'username', 'interactions', 'last_action', 'last_seen')
    search_fields = ('first_name', 'last_name', 'username', 'tg_id')
    ordering = ('-last_seen',)


@admin.register(TelegramAuthSession)
class TelegramAuthSessionAdmin(admin.ModelAdmin):
    list_display = ('code', 'user', 'status', 'created_at', 'expires_at')
    list_filter = ('status',)
