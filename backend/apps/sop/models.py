import uuid
from decimal import Decimal
from django.db import models
from django.core.validators import MinValueValidator

JKE = 79200

CF_CHOICES = [
    (Decimal('0.4'), 'Integrated (0.4)'),
    (Decimal('0.7'), 'Linked (0.7)'),
    (Decimal('1.0'), 'Standalone (1.0)'),
]
AF_CHOICES = [
    (Decimal('0.1'), 'Highly Automated (0.1)'),
    (Decimal('0.5'), 'System-Assisted (0.5)'),
    (Decimal('1.0'), 'Manual (1.0)'),
]
BF_CHOICES = [
    (Decimal('0.2'), 'Bulk (0.2)'),
    (Decimal('0.6'), 'Scheduled (0.6)'),
    (Decimal('1.0'), 'Real-Time (1.0)'),
]
PF_CHOICES = [
    (Decimal('0.0'), 'External (0.0)'),
    (Decimal('0.2'), 'Approver (0.2)'),
    (Decimal('0.5'), 'Joint/Conditional (0.5)'),
    (Decimal('1.0'), 'Primary (1.0)'),
]
EF_CHOICES = [
    (0, 'External/Parallel-Sub (0)'),
    (1, 'Internal/Parallel-Max (1)'),
]


class SOP(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    probis = models.ForeignKey('core.Probis', on_delete=models.CASCADE, related_name='sops')
    kode = models.CharField(max_length=40)
    nama = models.CharField(max_length=255)
    urutan = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan', 'kode']
        verbose_name = 'SOP'

    def __str__(self):
        return f"{self.kode} — {self.nama}"

    def get_fte(self):
        total_te = sum(a.get_te() for a in self.aktivitas_set.all())
        return total_te / JKE


class Aktivitas(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sop = models.ForeignKey(SOP, on_delete=models.CASCADE, related_name='aktivitas_set')
    urutan = models.IntegerField(default=0)
    kegiatan = models.CharField(max_length=500, blank=True, default='')
    output = models.CharField(max_length=500, blank=True, default='')

    t_sop = models.DecimalField(
        max_digits=10, decimal_places=2, default=0,
        validators=[MinValueValidator(0)]
    )
    v = models.DecimalField(
        max_digits=10, decimal_places=2, default=0,
        validators=[MinValueValidator(0)]
    )

    cf = models.DecimalField(max_digits=3, decimal_places=1, choices=CF_CHOICES, default=Decimal('1.0'))
    af = models.DecimalField(max_digits=3, decimal_places=1, choices=AF_CHOICES, default=Decimal('1.0'))
    bf = models.DecimalField(max_digits=3, decimal_places=1, choices=BF_CHOICES, default=Decimal('1.0'))
    pf = models.DecimalField(max_digits=3, decimal_places=1, choices=PF_CHOICES, default=Decimal('1.0'))
    ef = models.IntegerField(choices=EF_CHOICES, default=1)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['urutan']
        verbose_name_plural = 'aktivitas'

    def get_te(self):
        return (
            float(self.t_sop) * float(self.v) *
            float(self.cf) * float(self.af) *
            float(self.bf) * float(self.pf) * self.ef
        )

    def get_fte(self):
        return self.get_te() / JKE
