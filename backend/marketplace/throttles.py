from rest_framework.throttling import SimpleRateThrottle


class _BaseIPThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        if not ident:
            return None
        return self.cache_format % {'scope': self.scope, 'ident': ident}


class AuthRateThrottle(_BaseIPThrottle):
    """Protect login, OAuth, and password endpoints against brute-force."""
    scope = 'auth'


class RegisterRateThrottle(_BaseIPThrottle):
    """Prevent mass fake account creation."""
    scope = 'auth_register'


class UploadRateThrottle(SimpleRateThrottle):
    scope = 'upload'

    def get_cache_key(self, request, view):
        ident = request.user.pk if (request.user and request.user.is_authenticated) else self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': ident}


class AlertRateThrottle(_BaseIPThrottle):
    """Prevent Telegram alert spam on unauthenticated product alert endpoint."""
    scope = 'alert'


class UgcRateThrottle(SimpleRateThrottle):
    scope = 'ugc'

    def get_cache_key(self, request, view):
        ident = request.user.pk if (request.user and request.user.is_authenticated) else self.get_ident(request)
        return self.cache_format % {'scope': self.scope, 'ident': ident}
