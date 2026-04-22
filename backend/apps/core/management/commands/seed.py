from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.core.models import Kedeputian, Direktorat, Tim, Probis
from apps.sop.models import SOP, Aktivitas
from decimal import Decimal


class Command(BaseCommand):
    help = 'Seed database with initial development data'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')

        kedeputian, _ = Kedeputian.objects.get_or_create(
            short_name='Kedeputian THD',
            defaults={
                'nama': 'Deputi Transformasi Hijau dan Digital',
            }
        )

        direktorat_data = [
            {'kode': 'PED', 'nama': 'Direktorat Pengembangan Ekosistem Digital', 'urutan': 1},
            {'kode': 'DKB', 'nama': 'Direktorat Data dan Kecerdasan Buatan', 'urutan': 2},
            {'kode': 'TH', 'nama': 'Direktorat Transformasi Hijau', 'urutan': 3},
        ]

        for d in direktorat_data:
            direktorat, _ = Direktorat.objects.get_or_create(
                kode=d['kode'],
                kedeputian=kedeputian,
                defaults={'nama': d['nama'], 'urutan': d['urutan']}
            )

        dkb = Direktorat.objects.get(nama__icontains='Data dan Kecerdasan', kedeputian=kedeputian)
        tim_a, _ = Tim.objects.get_or_create(
            kode='DKB.A',
            direktorat=dkb,
            defaults={'nama': 'Tim Pengelolaan Data', 'urutan': 1}
        )
        tim_b, _ = Tim.objects.get_or_create(
            kode='DKB.B',
            direktorat=dkb,
            defaults={'nama': 'Tim Kecerdasan Buatan', 'urutan': 2}
        )

        probis, _ = Probis.objects.get_or_create(
            kode='DKB.B.1',
            tim=tim_b,
            defaults={'nama': 'Pengembangan Model AI', 'urutan': 1}
        )

        sop, _ = SOP.objects.get_or_create(
            kode='DKB.B.1.1',
            probis=probis,
            defaults={'nama': 'SOP Pelatihan Model Machine Learning', 'urutan': 1}
        )

        if not sop.aktivitas_set.exists():
            Aktivitas.objects.create(
                sop=sop,
                urutan=1,
                kegiatan='Pengumpulan dan pembersihan dataset',
                output='Dataset bersih tervalidasi',
                t_sop=Decimal('120'),
                v=Decimal('12'),
                cf=Decimal('1.0'),
                af=Decimal('0.5'),
                bf=Decimal('0.6'),
                pf=Decimal('1.0'),
                ef=1,
            )
            Aktivitas.objects.create(
                sop=sop,
                urutan=2,
                kegiatan='Training model dengan hyperparameter tuning',
                output='Model terlatih',
                t_sop=Decimal('240'),
                v=Decimal('12'),
                cf=Decimal('0.7'),
                af=Decimal('0.1'),
                bf=Decimal('0.2'),
                pf=Decimal('1.0'),
                ef=1,
            )
            Aktivitas.objects.create(
                sop=sop,
                urutan=3,
                kegiatan='Review model oleh unit lain',
                output='Laporan review',
                t_sop=Decimal('60'),
                v=Decimal('12'),
                cf=Decimal('1.0'),
                af=Decimal('1.0'),
                bf=Decimal('1.0'),
                pf=Decimal('0.0'),
                ef=0,
            )

        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser('admin', 'admin@sigabk.local', 'admin123')
            self.stdout.write(self.style.SUCCESS('Created superuser: admin / admin123'))

        self.stdout.write(self.style.SUCCESS('Seeding complete.'))
