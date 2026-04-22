import uuid
import math
from django.db import models

JKE = 79200  # menit per tahun — KONSTANTA


class Kedeputian(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nama = models.CharField(max_length=255)
    short_name = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.nama


class Direktorat(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kedeputian = models.ForeignKey(Kedeputian, on_delete=models.CASCADE, related_name='direktorats')
    kode = models.CharField(max_length=20)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']

    def __str__(self):
        return f"{self.kode} — {self.nama}"

    def get_total_fte(self):
        from apps.sop.models import Aktivitas
        aktivitas_qs = Aktivitas.objects.filter(sop__probis__tim__direktorat=self)
        total_te = sum(a.get_te() for a in aktivitas_qs)
        return total_te / JKE

    def get_headcount(self):
        return math.ceil(self.get_total_fte())

    def get_sop_count(self):
        from apps.sop.models import SOP
        return SOP.objects.filter(probis__tim__direktorat=self).count()


class Tim(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    direktorat = models.ForeignKey(Direktorat, on_delete=models.CASCADE, related_name='tims')
    kode = models.CharField(max_length=20)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']

    def __str__(self):
        return f"{self.kode} — {self.nama}"

    def get_total_fte(self):
        from apps.sop.models import Aktivitas
        aktivitas_qs = Aktivitas.objects.filter(sop__probis__tim=self)
        total_te = sum(a.get_te() for a in aktivitas_qs)
        return total_te / JKE

    def get_headcount(self):
        return math.ceil(self.get_total_fte())

    def get_sop_count(self):
        from apps.sop.models import SOP
        return SOP.objects.filter(probis__tim=self).count()


class Probis(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tim = models.ForeignKey(Tim, on_delete=models.CASCADE, related_name='probis_set')
    kode = models.CharField(max_length=30)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']
        verbose_name_plural = 'probis'

    def __str__(self):
        return f"{self.kode} — {self.nama}"

    def get_total_fte(self):
        from apps.sop.models import Aktivitas
        aktivitas_qs = Aktivitas.objects.filter(sop__probis=self)
        total_te = sum(a.get_te() for a in aktivitas_qs)
        return total_te / JKE
