from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    message = 'Требуются права администратора'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_staff:
            return True
        profile = getattr(request.user, 'profile', None)
        return bool(profile and profile.role == 'admin')
