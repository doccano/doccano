from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from examples.filters import ExampleFilter, ExampleOrderingFilter
from examples.models import Example
from examples.serializers import ExampleSerializer
from projects.models import Member, Project
from projects.permissions import IsProjectAdmin, IsProjectStaffAndReadOnly


class ExampleList(generics.ListCreateAPIView):
    serializer_class = ExampleSerializer
    permission_classes = [IsAuthenticated & (IsProjectAdmin | IsProjectStaffAndReadOnly)]
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, ExampleOrderingFilter)
    ordering_fields = (
        "created_at",
        "updated_at",
        "score",
        "status",
        "text",
        "upload_name",
        "metadata",
        "assignee_name",
    )
    search_fields = ("text", "filename", "upload_name")
    model = Example
    filterset_class = ExampleFilter

    @property
    def project(self):
        return get_object_or_404(Project, pk=self.kwargs["project_id"])

    def get_queryset(self):
        member = get_object_or_404(Member, project=self.project, user=self.request.user)
        if member.is_admin():
            return self.model.objects.filter(project=self.project)

        queryset = self.model.objects.filter(project=self.project, assignments__assignee=self.request.user)
        if self.project.random_order:
            queryset = queryset.order_by("assignments__id")
        return queryset

    def perform_create(self, serializer):
        serializer.save(project=self.project)

    def list(self, request, *args, **kwargs):
        target = request.query_params.get("locate")
        if target is None:
            return super().list(request, *args, **kwargs)

        example_id = serializers.IntegerField(min_value=1).run_validation(target)
        examples = self.filter_queryset(self.get_queryset())
        if not examples.filter(pk=example_id).exists():
            return Response({"offset": None})
        ids = examples.values_list("pk", flat=True).iterator()
        offset = next((index for index, item_id in enumerate(ids) if item_id == example_id), None)
        return Response({"offset": offset})

    def delete(self, request, *args, **kwargs):
        queryset = self.project.examples
        delete_ids = request.data["ids"]
        if delete_ids:
            queryset.filter(pk__in=delete_ids).delete()
        else:
            queryset.all().delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExampleDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ExampleSerializer
    lookup_url_kwarg = "example_id"
    permission_classes = [IsAuthenticated & (IsProjectAdmin | IsProjectStaffAndReadOnly)]

    def get_queryset(self):
        return Example.objects.filter(project_id=self.kwargs["project_id"])
