from django.db.models import Exists, OuterRef, Q, QuerySet, Subquery, TextField
from django.db.models.functions import Cast
from django_filters.rest_framework import BooleanFilter, CharFilter, FilterSet
from rest_framework.filters import OrderingFilter

from .models import Assignment, Example, ExampleState


def confirmed_for(user):
    states = ExampleState.objects.filter(example_id=OuterRef("pk"))
    return Exists(states.filter(Q(confirmed_by=user) | Q(example__project__collaborative_annotation=True)))


class ExampleOrderingFilter(OrderingFilter):
    def filter_queryset(self, request, queryset, view):
        ordering = self.get_ordering(request, queryset, view)
        if not ordering:
            return queryset

        fields = {field.lstrip("-") for field in ordering}
        aliases = {}
        if "status" in fields:
            aliases["status"] = confirmed_for(request.user)
        if "metadata" in fields:
            aliases["metadata"] = Cast("meta", TextField())
        if "assignee_name" in fields:
            assignees = Assignment.objects.filter(example_id=OuterRef("pk")).order_by("assignee__username")
            aliases["assignee_name"] = Subquery(assignees.values("assignee__username")[:1])
        return queryset.alias(**aliases).order_by(*ordering, "id")


class ExampleFilter(FilterSet):
    confirmed = BooleanFilter(field_name="states", method="filter_by_state")
    label = CharFilter(method="filter_by_label")
    assignee = CharFilter(method="filter_by_assignee")

    def filter_by_state(self, queryset, field_name, is_confirmed: bool):
        return queryset.alias(confirmed_status=confirmed_for(self.request.user)).filter(confirmed_status=is_confirmed)

    def filter_by_label(self, queryset: QuerySet, field_name: str, label: str) -> QuerySet:
        """Filter examples by a given label name.

        This performs filtering on all of the following labels at once:
        - categories
        - spans
        - relations
        - bboxes
        - segmentations

        Todo: Consider project type to make filtering more efficient.

        Args:
            queryset (QuerySet): QuerySet to filter.
            field_name (str): This equals to `label`.
            label (str): The label name to filter.

        Returns:
            QuerySet: Filtered examples.
        """
        queryset = queryset.filter(
            Q(categories__label__text=label)
            | Q(spans__label__text=label)
            | Q(relations__type__text=label)
            | Q(bboxes__label__text=label)
            | Q(segmentations__label__text=label)
        )
        return queryset.distinct()

    def filter_by_assignee(self, queryset: QuerySet, field_name: str, assignee: str) -> QuerySet:
        return queryset.filter(assignments__assignee__username=assignee)

    class Meta:
        model = Example
        fields = ("project", "text", "created_at", "updated_at", "label", "assignee")
