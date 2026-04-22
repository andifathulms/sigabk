from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.core.views import KedeputianViewSet, DirektoratViewSet, TimViewSet, ProbisViewSet
from apps.sop.views import SOPViewSet, AktivitasViewSet
from apps.core.views import StatsSummaryView

router = DefaultRouter()
router.register(r'kedeputian', KedeputianViewSet)
router.register(r'direktorat', DirektoratViewSet)
router.register(r'tim', TimViewSet)
router.register(r'probis', ProbisViewSet)
router.register(r'sop', SOPViewSet)
router.register(r'aktivitas', AktivitasViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/auth/', include('apps.auth_api.urls')),
    path('api/stats/summary/', StatsSummaryView.as_view(), name='stats-summary'),
]
