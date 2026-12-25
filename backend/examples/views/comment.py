from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from examples.models import Comment, Example
from examples.permissions import IsOwnComment
from examples.serializers import CommentSerializer
from projects.permissions import IsProjectMember


class CommentList(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated & IsProjectMember]
    serializer_class = CommentSerializer
    filter_backends = (DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter)
    filterset_fields = ["example"]
    search_fields = ("text",)
    ordering_fields = ("created_at", "example", "id")

    def get_queryset(self):
        queryset = Comment.objects.filter(example__project_id=self.kwargs["project_id"])
        return queryset

    def perform_create(self, serializer):
        example_id = serializers.IntegerField(min_value=1).run_validation(self.request.query_params.get("example"))
        example = get_object_or_404(Example, pk=example_id, project_id=self.kwargs["project_id"])
        serializer.save(example=example, user=self.request.user)

    def delete(self, request, *args, **kwargs):
        delete_ids = request.data["ids"]
        self.get_queryset().filter(user=request.user, pk__in=delete_ids).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CommentDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CommentSerializer
    lookup_url_kwarg = "comment_id"
    permission_classes = [IsAuthenticated & IsProjectMember & IsOwnComment]

    def get_queryset(self):
        return Comment.objects.filter(example__project_id=self.kwargs["project_id"])
