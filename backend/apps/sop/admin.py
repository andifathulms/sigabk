from django.contrib import admin
from .models import SOP, Aktivitas


@admin.register(SOP)
class SOPAdmin(admin.ModelAdmin):
    list_display = ['kode', 'nama', 'probis', 'urutan']
    list_filter = ['probis__tim__direktorat']


@admin.register(Aktivitas)
class AktivitasAdmin(admin.ModelAdmin):
    list_display = ['kegiatan', 'sop', 't_sop', 'v', 'cf', 'af', 'bf', 'pf', 'ef']
    list_filter = ['sop__probis__tim']
