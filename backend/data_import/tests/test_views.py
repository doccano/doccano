from django.core.files.uploadedfile import SimpleUploadedFile
from django_drf_filepond.models import TemporaryUpload
from rest_framework import status
from rest_framework.reverse import reverse

from api.tests.utils import CRUDMixin
from projects.models import ProjectType
from projects.tests.utils import prepare_project


class TestImportCatalog(CRUDMixin):
    def setUp(self):
        self.project = prepare_project(task=ProjectType.DOCUMENT_CLASSIFICATION)
        self.url = reverse(viewname="catalog", args=[self.project.item.id])

    def test_allows_project_admin_to_list_catalog(self):
        response = self.assert_fetch(self.project.admin, status.HTTP_200_OK)
        for item in response.data:
            self.assertIn("name", item)

    def test_denies_project_staff_to_list_catalog(self):
        for member in self.project.staffs:
            self.assert_fetch(member, status.HTTP_403_FORBIDDEN)

    def test_revert_temporary_upload_returns_an_empty_response(self):
        self.client.force_login(self.project.admin)
        upload = self.client.post(
            "/v1/fp/process/",
            {"filepond": SimpleUploadedFile("example.txt", b"Example", content_type="text/plain")},
            format="multipart",
        )
        self.assertEqual(upload.status_code, status.HTTP_200_OK)
        upload_id = upload.content.decode().strip()
        response = self.client.generic(
            "DELETE", reverse("revert-temporary-upload"), upload_id, content_type="text/plain"
        )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(response.content, b"")
        self.assertFalse(TemporaryUpload.objects.filter(upload_id=upload_id).exists())
