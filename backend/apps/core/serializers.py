from rest_framework import serializers
from .models import Kedeputian, Direktorat, Tim, Probis


class ProbisSerializer(serializers.ModelSerializer):
    fte = serializers.SerializerMethodField()

    class Meta:
        model = Probis
        fields = ['id', 'tim', 'kode', 'nama', 'urutan', 'fte', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']

    def get_fte(self, obj):
        return round(obj.get_total_fte(), 6)


class TimSerializer(serializers.ModelSerializer):
    probis_set = ProbisSerializer(many=True, read_only=True)
    total_fte = serializers.SerializerMethodField()
    headcount = serializers.SerializerMethodField()
    sop_count = serializers.SerializerMethodField()
    probis_count = serializers.SerializerMethodField()

    class Meta:
        model = Tim
        fields = [
            'id', 'direktorat', 'kode', 'nama', 'urutan',
            'total_fte', 'headcount', 'sop_count', 'probis_count',
            'probis_set', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_total_fte(self, obj):
        return round(obj.get_total_fte(), 6)

    def get_headcount(self, obj):
        return obj.get_headcount()

    def get_sop_count(self, obj):
        return obj.get_sop_count()

    def get_probis_count(self, obj):
        return obj.probis_set.count()


class TimListSerializer(serializers.ModelSerializer):
    total_fte = serializers.SerializerMethodField()
    headcount = serializers.SerializerMethodField()
    sop_count = serializers.SerializerMethodField()
    probis_count = serializers.SerializerMethodField()

    class Meta:
        model = Tim
        fields = [
            'id', 'direktorat', 'kode', 'nama', 'urutan',
            'total_fte', 'headcount', 'sop_count', 'probis_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_total_fte(self, obj):
        return round(obj.get_total_fte(), 6)

    def get_headcount(self, obj):
        return obj.get_headcount()

    def get_sop_count(self, obj):
        return obj.get_sop_count()

    def get_probis_count(self, obj):
        return obj.probis_set.count()


class DirektoratSerializer(serializers.ModelSerializer):
    tims = TimListSerializer(many=True, read_only=True)
    total_fte = serializers.SerializerMethodField()
    headcount = serializers.SerializerMethodField()
    sop_count = serializers.SerializerMethodField()
    tim_count = serializers.SerializerMethodField()

    class Meta:
        model = Direktorat
        fields = [
            'id', 'kedeputian', 'kode', 'nama', 'urutan',
            'total_fte', 'headcount', 'sop_count', 'tim_count',
            'tims', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_total_fte(self, obj):
        return round(obj.get_total_fte(), 6)

    def get_headcount(self, obj):
        return obj.get_headcount()

    def get_sop_count(self, obj):
        return obj.get_sop_count()

    def get_tim_count(self, obj):
        return obj.tims.count()


class DirektoratListSerializer(serializers.ModelSerializer):
    total_fte = serializers.SerializerMethodField()
    headcount = serializers.SerializerMethodField()
    sop_count = serializers.SerializerMethodField()
    tim_count = serializers.SerializerMethodField()

    class Meta:
        model = Direktorat
        fields = [
            'id', 'kedeputian', 'kode', 'nama', 'urutan',
            'total_fte', 'headcount', 'sop_count', 'tim_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_total_fte(self, obj):
        return round(obj.get_total_fte(), 6)

    def get_headcount(self, obj):
        return obj.get_headcount()

    def get_sop_count(self, obj):
        return obj.get_sop_count()

    def get_tim_count(self, obj):
        return obj.tims.count()


class KedeputianSerializer(serializers.ModelSerializer):
    direktorats = DirektoratListSerializer(many=True, read_only=True)
    total_fte = serializers.SerializerMethodField()
    headcount = serializers.SerializerMethodField()
    total_sop = serializers.SerializerMethodField()

    class Meta:
        model = Kedeputian
        fields = [
            'id', 'nama', 'short_name',
            'total_fte', 'headcount', 'total_sop',
            'direktorats', 'created_at', 'updated_at'
        ]
        read_only_fields = ['created_at', 'updated_at']

    def get_total_fte(self, obj):
        from apps.sop.models import Aktivitas
        from .models import JKE
        aktivitas_qs = Aktivitas.objects.filter(sop__probis__tim__direktorat__kedeputian=obj)
        total_te = sum(a.get_te() for a in aktivitas_qs)
        return round(total_te / JKE, 6)

    def get_headcount(self, obj):
        import math
        return math.ceil(self.get_total_fte(obj))

    def get_total_sop(self, obj):
        from apps.sop.models import SOP
        return SOP.objects.filter(probis__tim__direktorat__kedeputian=obj).count()
