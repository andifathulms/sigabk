from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import SOP, Aktivitas
from .serializers import SOPSerializer, SOPListSerializer, AktivitasSerializer


class SOPViewSet(viewsets.ModelViewSet):
    queryset = SOP.objects.all()

    def get_serializer_class(self):
        if self.action == 'list':
            return SOPListSerializer
        return SOPSerializer

    def get_queryset(self):
        qs = SOP.objects.all()
        probis_id = self.request.query_params.get('probis')
        if probis_id:
            qs = qs.filter(probis_id=probis_id)
        return qs

    @action(detail=True, methods=['get'])
    def stats(self, request, pk=None):
        sop = self.get_object()
        return Response({
            'id': str(sop.id),
            'kode': sop.kode,
            'nama': sop.nama,
            'fte': round(sop.get_fte(), 6),
            'aktivitas_count': sop.aktivitas_set.count(),
        })


class AktivitasViewSet(viewsets.ModelViewSet):
    queryset = Aktivitas.objects.all()
    serializer_class = AktivitasSerializer

    def get_queryset(self):
        qs = Aktivitas.objects.all()
        sop_id = self.request.query_params.get('sop')
        if sop_id:
            qs = qs.filter(sop_id=sop_id)
        return qs

    @action(detail=False, methods=['post'], url_path='bulk-update')
    def bulk_update(self, request):
        updates = request.data
        if not isinstance(updates, list):
            return Response({'error': 'Expected a list'}, status=status.HTTP_400_BAD_REQUEST)

        results = []
        for item in updates:
            item_id = item.get('id')
            try:
                instance = Aktivitas.objects.get(id=item_id)
                serializer = AktivitasSerializer(instance, data=item, partial=True)
                if serializer.is_valid():
                    serializer.save()
                    results.append(serializer.data)
                else:
                    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            except Aktivitas.DoesNotExist:
                return Response({'error': f'Aktivitas {item_id} not found'}, status=status.HTTP_404_NOT_FOUND)

        return Response(results)
