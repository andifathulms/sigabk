import math
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Kedeputian, Direktorat, Tim, Probis, JKE
from .serializers import (
    KedeputianSerializer, DirektoratSerializer, DirektoratListSerializer,
    TimSerializer, TimListSerializer, ProbisSerializer
)


class KedeputianViewSet(viewsets.ModelViewSet):
    queryset = Kedeputian.objects.all()
    serializer_class = KedeputianSerializer


class DirektoratViewSet(viewsets.ModelViewSet):
    queryset = Direktorat.objects.all()

    def get_serializer_class(self):
        if self.action in ['list']:
            return DirektoratListSerializer
        return DirektoratSerializer

    def get_queryset(self):
        qs = Direktorat.objects.all()
        kedeputian_id = self.request.query_params.get('kedeputian')
        if kedeputian_id:
            qs = qs.filter(kedeputian_id=kedeputian_id)
        return qs

    @action(detail=True, methods=['get'])
    def stats(self, request, pk=None):
        direktorat = self.get_object()
        return Response({
            'id': str(direktorat.id),
            'kode': direktorat.kode,
            'nama': direktorat.nama,
            'total_fte': round(direktorat.get_total_fte(), 4),
            'headcount': direktorat.get_headcount(),
            'tim_count': direktorat.tims.count(),
            'sop_count': direktorat.get_sop_count(),
        })


class TimViewSet(viewsets.ModelViewSet):
    queryset = Tim.objects.all()

    def get_serializer_class(self):
        if self.action in ['list']:
            return TimListSerializer
        return TimSerializer

    def get_queryset(self):
        qs = Tim.objects.all()
        direktorat_id = self.request.query_params.get('direktorat')
        if direktorat_id:
            qs = qs.filter(direktorat_id=direktorat_id)
        return qs

    @action(detail=True, methods=['get'])
    def stats(self, request, pk=None):
        tim = self.get_object()
        return Response({
            'id': str(tim.id),
            'kode': tim.kode,
            'nama': tim.nama,
            'total_fte': round(tim.get_total_fte(), 4),
            'headcount': tim.get_headcount(),
            'probis_count': tim.probis_set.count(),
            'sop_count': tim.get_sop_count(),
        })


class ProbisViewSet(viewsets.ModelViewSet):
    queryset = Probis.objects.all()
    serializer_class = ProbisSerializer

    def get_queryset(self):
        qs = Probis.objects.all()
        tim_id = self.request.query_params.get('tim')
        if tim_id:
            qs = qs.filter(tim_id=tim_id)
        return qs


class StatsSummaryView(APIView):
    def get(self, request):
        from apps.sop.models import Aktivitas, SOP
        aktivitas_qs = Aktivitas.objects.all()
        total_te = sum(a.get_te() for a in aktivitas_qs)
        total_fte = total_te / JKE
        total_headcount = math.ceil(total_fte)
        total_sop = SOP.objects.count()
        return Response({
            'total_fte': round(total_fte, 4),
            'total_headcount': total_headcount,
            'total_sop': total_sop,
        })
