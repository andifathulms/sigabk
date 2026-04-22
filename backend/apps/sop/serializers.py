from rest_framework import serializers
from .models import Aktivitas, SOP


class AktivitasSerializer(serializers.ModelSerializer):
    te = serializers.SerializerMethodField()
    fte = serializers.SerializerMethodField()

    class Meta:
        model = Aktivitas
        fields = [
            'id', 'sop', 'urutan', 'kegiatan', 'output',
            't_sop', 'v', 'cf', 'af', 'bf', 'pf', 'ef',
            'te', 'fte',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['te', 'fte', 'created_at', 'updated_at']

    def get_te(self, obj):
        return round(obj.get_te(), 4)

    def get_fte(self, obj):
        return round(obj.get_fte(), 6)


class SOPSerializer(serializers.ModelSerializer):
    aktivitas = AktivitasSerializer(many=True, read_only=True, source='aktivitas_set')
    fte = serializers.SerializerMethodField()

    class Meta:
        model = SOP
        fields = ['id', 'probis', 'kode', 'nama', 'urutan', 'aktivitas', 'fte', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']

    def get_fte(self, obj):
        return round(obj.get_fte(), 6)


class SOPListSerializer(serializers.ModelSerializer):
    fte = serializers.SerializerMethodField()
    aktivitas_count = serializers.SerializerMethodField()

    class Meta:
        model = SOP
        fields = ['id', 'probis', 'kode', 'nama', 'urutan', 'fte', 'aktivitas_count', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']

    def get_fte(self, obj):
        return round(obj.get_fte(), 6)

    def get_aktivitas_count(self, obj):
        return obj.aktivitas_set.count()
