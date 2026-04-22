from django.contrib import admin
from .models import Kedeputian, Direktorat, Tim, Probis


@admin.register(Kedeputian)
class KedeputianAdmin(admin.ModelAdmin):
    list_display = ['nama', 'short_name', 'created_at']


@admin.register(Direktorat)
class DirektoratAdmin(admin.ModelAdmin):
    list_display = ['kode', 'nama', 'kedeputian', 'urutan']
    list_filter = ['kedeputian']


@admin.register(Tim)
class TimAdmin(admin.ModelAdmin):
    list_display = ['kode', 'nama', 'direktorat', 'urutan']
    list_filter = ['direktorat']


@admin.register(Probis)
class ProbisAdmin(admin.ModelAdmin):
    list_display = ['kode', 'nama', 'tim', 'urutan']
    list_filter = ['tim__direktorat']
