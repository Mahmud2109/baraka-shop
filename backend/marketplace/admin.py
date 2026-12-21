from django.contrib import admin
from .models import Order, OrderItem, Product, PromoCode, Question, Review, Seller, UserProfile

admin.site.register(UserProfile)
admin.site.register(Seller)
admin.site.register(Product)
admin.site.register(PromoCode)
admin.site.register(Order)
admin.site.register(OrderItem)
admin.site.register(Review)
admin.site.register(Question)
