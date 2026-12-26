from django.conf import settings
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils.http import urlencode
from rest_framework import status
from rest_framework.reverse import reverse

from .utils import make_assignment, make_comment, make_doc, make_example_state
from api.tests.utils import CRUDMixin
from examples.models import Example
from projects.models import ProjectType
from projects.tests.utils import make_project, prepare_project
from users.tests.utils import make_user


class TestExampleListAPI(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        self.non_member = make_user()
        self.example = make_doc(self.project.item)
        for member in self.project.members:
            make_assignment(self.project.item, self.example, member)
        self.data = {"text": "example"}
        self.url = reverse(viewname="example_list", args=[self.project.item.id])

    def test_allows_project_member_to_list_examples(self):
        for member in self.project.members:
            response = self.assert_fetch(member, status.HTTP_200_OK)
            self.assertEqual(response.data["count"], 1)
            self.assertIn("results", response.data)
            for item in response.data["results"]:
                self.assertIn("text", item)

    def test_locate_respects_ordering_and_assignments(self):
        other = make_doc(self.project.item)
        list_url = self.url
        self.url = f"{list_url}?ordering=-created_at&locate={self.example.id}"
        self.assertEqual(self.assert_fetch(self.project.admin, status.HTTP_200_OK).data, {"offset": 1})
        self.url = f"{list_url}?locate={other.id}"
        self.assertEqual(self.assert_fetch(self.project.annotator, status.HTTP_200_OK).data, {"offset": None})

    def test_denies_non_project_member_to_list_examples(self):
        self.assert_fetch(self.non_member, status.HTTP_403_FORBIDDEN)

    def test_denies_unauthenticated_user_to_list_examples(self):
        self.assert_fetch(expected=status.HTTP_403_FORBIDDEN)

    def test_allows_project_admin_to_create_example(self):
        response = self.assert_create(self.project.admin, status.HTTP_201_CREATED)
        self.assertEqual(response.data["text"], self.data["text"])

    def test_denies_non_admin_to_create_example(self):
        for member in self.project.staffs:
            self.assert_create(member, status.HTTP_403_FORBIDDEN)

    def test_denies_unauthenticated_user_to_create_example(self):
        self.assert_create(expected=status.HTTP_403_FORBIDDEN)

    def test_pages_do_not_overlap_when_sort_values_are_equal(self):
        annotator = self.project.annotator
        for _ in range(9):
            make_assignment(self.project.item, make_doc(self.project.item), annotator)
        Example.objects.update(created_at=self.example.created_at, score=100)
        expected = list(Example.objects.order_by("id").values_list("id", flat=True))
        self.client.force_login(annotator)
        for ordering in ["", "created_at", "-created_at", "score", "-score"]:
            with self.subTest(ordering=ordering):
                ids = []
                for offset in range(0, len(expected), 2):
                    response = self.client.get(self.url, {"limit": 2, "offset": offset, "ordering": ordering})
                    ids.extend(item["id"] for item in response.data["results"])
                self.assertEqual(ids, expected)

    def test_example_is_not_approved_if_another_user_approve_it(self):
        make_example_state(self.example, self.project.admin)
        response = self.assert_fetch(self.project.annotator, status.HTTP_200_OK)
        self.assertFalse(response.data["results"][0]["is_confirmed"])

    def test_sorts_by_status_before_paginating(self):
        finished = make_doc(self.project.item)
        make_example_state(finished, self.project.admin)
        url = self.url
        for ordering, offset, expected in [
            ("-status", 0, finished),
            ("status", 0, self.example),
            ("status", 1, finished),
        ]:
            with self.subTest(ordering=ordering, offset=offset):
                self.url = f"{url}?ordering={ordering}&limit=1&offset={offset}"
                response = self.assert_fetch(self.project.admin, status.HTTP_200_OK)
                self.assertEqual([example["id"] for example in response.data["results"]], [expected.id])


class TestExampleListCollaborative(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION, collaborative_annotation=True)
        self.example = make_doc(self.project.item)
        for member in self.project.members:
            make_assignment(self.project.item, self.example, member)
        self.url = reverse(viewname="example_list", args=[self.project.item.id])

    def test_example_is_approved_if_someone_approve_it(self):
        admin = self.project.admin
        approver = self.project.approver

        make_example_state(self.example, admin)
        response = self.assert_fetch(admin, status.HTTP_200_OK)
        self.assertTrue(response.data["results"][0]["is_confirmed"])
        response = self.assert_fetch(approver, status.HTTP_200_OK)
        self.assertTrue(response.data["results"][0]["is_confirmed"])


class TestExampleListFilter(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        example1 = make_doc(self.project.item)
        example2 = make_doc(self.project.item)
        example3 = make_doc(self.project.item)
        for member in self.project.members:
            make_assignment(self.project.item, example1, member)
            make_assignment(self.project.item, example2, member)
            make_assignment(self.project.item, example3, member)
        make_example_state(example1, self.project.admin)

    def reverse(self, query_kwargs=None):
        base_url = reverse(viewname="example_list", args=[self.project.item.id])
        self.url = "{}?{}".format(base_url, urlencode(query_kwargs))

    def assert_filter(self, data, user, expected):
        self.reverse(query_kwargs=data)
        response = self.assert_fetch(user, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], expected)

    def test_returns_only_approved_examples(self):
        user = self.project.admin
        self.assert_filter(data={"confirmed": "True"}, user=user, expected=1)

    def test_returns_only_non_approved_examples(self):
        user = self.project.admin
        self.assert_filter(data={"confirmed": "False"}, user=user, expected=2)

    def test_returns_all_examples(self):
        user = self.project.admin
        self.assert_filter(data={"confirmed": ""}, user=user, expected=3)

    def test_does_not_return_approved_example_to_another_user(self):
        user = self.project.approver
        self.assert_filter(data={"confirmed": "True"}, user=user, expected=0)


class TestExampleListQueries(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        self.url = reverse(viewname="example_list", args=[self.project.item.id]) + "?limit=10"

    def add_examples(self, count):
        for _ in range(count):
            example = make_doc(self.project.item)
            example.annotations_approved_by = self.project.approver
            example.save()
            for member in self.project.members:
                make_assignment(self.project.item, example, member)
            make_example_state(example, self.project.annotator)
            make_comment(example, self.project.annotator)

    def count_queries(self, user, confirmed):
        self.client.force_login(user)
        self.client.get(self.url)  # warm the content type cache
        with CaptureQueriesContext(connection) as queries:
            response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        for item in response.data["results"]:
            self.assertEqual(item["is_confirmed"], confirmed)
            self.assertEqual(item["comment_count"], 1)
            self.assertEqual(item["annotation_approver"], self.project.approver.username)
            self.assertEqual(len(item["assignments"]), len(self.project.members))
        return len(queries)

    def assert_queries_do_not_grow(self, user, confirmed):
        self.add_examples(2)
        few = self.count_queries(user, confirmed)
        self.add_examples(4)
        many = self.count_queries(user, confirmed)
        self.assertEqual(many, few)

    def test_queries_do_not_grow_with_examples_for_admin(self):
        # the states belong to the annotator
        self.assert_queries_do_not_grow(self.project.admin, confirmed=False)

    def test_queries_do_not_grow_with_examples_for_annotator(self):
        self.assert_queries_do_not_grow(self.project.annotator, confirmed=True)

    def test_queries_do_not_grow_with_examples_in_random_order_project(self):
        self.project.item.random_order = True
        self.project.item.save()
        self.assert_queries_do_not_grow(self.project.annotator, confirmed=True)

    def test_queries_do_not_grow_with_examples_in_collaborative_project(self):
        self.project.item.collaborative_annotation = True
        self.project.item.save()
        self.assert_queries_do_not_grow(self.project.admin, confirmed=True)


class TestExampleDetail(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        self.non_member = make_user()
        example = make_doc(self.project.item)
        self.data = {"text": "example"}
        self.url = reverse(viewname="example_detail", args=[self.project.item.id, example.id])

    def test_allows_project_member_to_get_example(self):
        for member in self.project.members:
            response = self.assert_fetch(member, status.HTTP_200_OK)
            self.assertIn("text", response.data)

    def test_denies_non_project_member_to_get_example(self):
        self.assert_fetch(self.non_member, status.HTTP_403_FORBIDDEN)

    def test_example_detail_is_scoped_to_project(self):
        other_project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        example = make_doc(other_project.item)
        self.url = reverse(viewname="example_detail", args=[self.project.item.id, example.id])
        self.assert_fetch(self.project.admin, status.HTTP_404_NOT_FOUND)
        self.assert_update(self.project.admin, status.HTTP_404_NOT_FOUND)

    def test_denies_unauthenticated_user_to_get_example(self):
        self.assert_fetch(expected=status.HTTP_403_FORBIDDEN)

    def test_allows_project_admin_to_update_example(self):
        response = self.assert_update(self.project.admin, status.HTTP_200_OK)
        self.assertEqual(response.data["text"], self.data["text"])

    def test_denies_non_admin_to_update_example(self):
        for member in self.project.staffs:
            self.assert_update(member, status.HTTP_403_FORBIDDEN)

    def test_denies_non_project_member_to_update_example(self):
        self.assert_update(self.non_member, status.HTTP_403_FORBIDDEN)

    def test_allows_project_admin_to_delete_example(self):
        self.assert_delete(self.project.admin, status.HTTP_204_NO_CONTENT)

    def test_denies_non_admin_to_delete_example(self):
        for member in self.project.staffs:
            self.assert_delete(member, status.HTTP_403_FORBIDDEN)

    def test_denies_non_project_member_to_delete_example(self):
        self.assert_delete(self.non_member, status.HTTP_403_FORBIDDEN)


class TestExampleDetailOfAnotherProject(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        other_project = make_project(ProjectType.DOCUMENT_CLASSIFICATION, ["other"], [settings.ROLE_PROJECT_ADMIN])
        self.example = make_doc(other_project.item)
        self.data = {"text": "changed"}
        self.url = reverse(viewname="example_detail", args=[self.project.item.id, self.example.id])

    def test_does_not_return_example(self):
        for member in self.project.members:
            self.assert_fetch(member, status.HTTP_404_NOT_FOUND)

    def test_does_not_update_example(self):
        self.assert_update(self.project.admin, status.HTTP_404_NOT_FOUND)
        self.example.refresh_from_db()
        self.assertEqual(self.example.text, "example")

    def test_does_not_delete_example(self):
        self.assert_delete(self.project.admin, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Example.objects.filter(pk=self.example.pk).exists())
