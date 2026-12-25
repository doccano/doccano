from django.urls import include, path

from .views import DatasetCatalog, DatasetImportAPI, RevertTemporaryUpload

urlpatterns = [
    path("fp/revert/", RevertTemporaryUpload.as_view(), name="revert-temporary-upload"),
    path("fp/", include("django_drf_filepond.urls")),
    path(route="projects/<int:project_id>/upload", view=DatasetImportAPI.as_view(), name="upload"),
    path(route="projects/<int:project_id>/catalog", view=DatasetCatalog.as_view(), name="catalog"),
]
