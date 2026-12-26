from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from examples.filters import ExampleFilter
from examples.models import Assignment, Comment, Example, ExampleState
from examples.serializers import ExampleSerializer
from projects.models import Member, Project
from projects.permissions import IsProjectAdmin, IsProjectStaffAndReadOnly


class ExampleList(generics.ListCreateAPIView):
    serializer_class = ExampleSerializer
    permission_classes = [IsAuthenticated & (IsProjectAdmin | IsProjectStaffAndReadOnly)]
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    ordering_fields = ("created_at", "updated_at", "score")
    search_fields = ("text", "filename")
    model = Example
    filterset_class = ExampleFilter

    @property
    def project(self):
        return get_object_or_404(Project, pk=self.kwargs["project_id"])

    def get_queryset(self):
        project = self.project
        member = get_object_or_404(Member, project=project, user=self.request.user)
        if member.is_admin():
            queryset = self.model.objects.filter(project=project)
        else:
            queryset = self.model.objects.filter(project=project, assignments__assignee=self.request.user)
            if project.random_order:
                queryset = queryset.order_by("assignments__id")
        # is_confirmed only looks at the user's own state unless annotation is collaborative
        states = ExampleState.objects.all()
        if not project.collaborative_annotation:
            states = states.filter(confirmed_by=self.request.user)
        # the serializer reads these for every example
        return queryset.select_related("project", "annotations_approved_by").prefetch_related(
            Prefetch("states", queryset=states),
            # only counted, by comment_count
            Prefetch("comments", queryset=Comment.objects.only("id", "example")),
            Prefetch("assignments", queryset=Assignment.objects.select_related("assignee")),
        )

    def filter_queryset(self, queryset):
        queryset = super().filter_queryset(queryset)
        # created_at and score can be equal, so without a tie-breaker the pages can overlap
        ordering = queryset.query.order_by or self.model._meta.ordering
        return queryset.order_by(*ordering, "id")

    def perform_create(self, serializer):
        serializer.save(project=self.project)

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
        return Example.objects.filter(project=self.kwargs["project_id"])
