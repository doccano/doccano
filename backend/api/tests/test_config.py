import importlib
import sys
import tempfile
from contextlib import contextmanager
from importlib import reload
from os import environ
from pathlib import Path
from typing import Dict, Optional

from django.core.exceptions import ImproperlyConfigured
from django.test import TestCase

from config.settings import base as settings

LEGACY_DEFAULT_SECRET_KEY = "v8sk33sy82!uw3ty=!jjv5vp7=s2phrzw(m(hrn^f7e_#1h2al"
LEGACY_DOCKER_SECRET_KEY = "change-me-in-production"
VALID_TEST_SECRET_KEY = "a9f3c7e1b5d20486f1c3a5e7d9b02468a1c3e5f709b2d4e6"


class TestDatabaseUrl(TestCase):
    def test_sslmode_defaults_to_required(self):
        with setenv("DATABASE_URL", "pgsql://u:p@h/d"):
            self._assert_sslmode_is("require")

    def test_sslmode_not_set_for_sqlite(self):
        with setenv("DATABASE_URL", "sqlite:///some/path"):
            self._assert_sslmode_is(None)

    def test_sslmode_can_be_disabled_via_database_url(self):
        with setenv("DATABASE_URL", "pgsql://u:p@h/d?sslmode=disable"):
            self._assert_sslmode_is("disable")

    def test_sslmode_can_be_required_via_database_url(self):
        with setenv("DATABASE_URL", "pgsql://u:p@h/d?sslmode=require"):
            self._assert_sslmode_is("require")

    def test_database_url_with_complex_user(self):
        with setenv("DATABASE_URL", "pgsql://user%40host:p@h/d"):
            self._assert_user_is("user@host")

    def _assert_sslmode_is(self, expected):
        actual = settings.DATABASES["default"].get("OPTIONS", {}).get("sslmode")
        self.assertEqual(actual, expected)

    def _assert_user_is(self, expected):
        actual = settings.DATABASES["default"].get("USER", "")
        self.assertEqual(actual, expected)


class TestSecretKeyConfiguration(TestCase):
    def _import_production_settings(self):
        sys.modules.pop("config.settings.production", None)
        return importlib.import_module("config.settings.production")

    def test_production_rejects_missing_secret_key(self):
        with override_env({"SECRET_KEY": None, "DEBUG": None}):
            with self.assertRaises(ImproperlyConfigured):
                self._import_production_settings()

    def test_production_rejects_empty_and_whitespace_secret_key(self):
        for value in ("", "   "):
            with self.subTest(secret_key=value):
                with override_env({"SECRET_KEY": value, "DEBUG": None}):
                    with self.assertRaises(ImproperlyConfigured):
                        self._import_production_settings()

    def test_production_rejects_known_insecure_defaults(self):
        for value in (
            LEGACY_DEFAULT_SECRET_KEY,
            LEGACY_DOCKER_SECRET_KEY,
            "django-insecure-0123456789abcdefghijklmnopqrstuvwxyz",
        ):
            with self.subTest(secret_key=value):
                with override_env({"SECRET_KEY": value, "DEBUG": None}):
                    with self.assertRaises(ImproperlyConfigured):
                        self._import_production_settings()

    def test_production_rejects_short_secret_key(self):
        with override_env({"SECRET_KEY": "too-short-secret", "DEBUG": None}):
            with self.assertRaises(ImproperlyConfigured):
                self._import_production_settings()

    def test_production_accepts_strong_secret_key(self):
        with override_env({"SECRET_KEY": VALID_TEST_SECRET_KEY, "DEBUG": None}):
            prod_settings = self._import_production_settings()
            self.assertFalse(prod_settings.DEBUG)
            self.assertEqual(prod_settings.SECRET_KEY, VALID_TEST_SECRET_KEY)

    def test_base_rejects_insecure_secret_key_when_debug_false(self):
        for value in (None, LEGACY_DEFAULT_SECRET_KEY, LEGACY_DOCKER_SECRET_KEY, "short"):
            with self.subTest(secret_key=value):
                with override_env({"SECRET_KEY": value, "DEBUG": "False"}):
                    with self.assertRaises(ImproperlyConfigured):
                        reload(settings)

    def test_development_generates_ephemeral_secret_key_when_unset(self):
        with override_env({"SECRET_KEY": None, "DEBUG": "True"}):
            reload(settings)
            self.assertTrue(settings.DEBUG)
            self.assertTrue(settings.SECRET_KEY)
            self.assertNotEqual(settings.SECRET_KEY, LEGACY_DEFAULT_SECRET_KEY)
            self.assertNotEqual(settings.SECRET_KEY, LEGACY_DOCKER_SECRET_KEY)

    def test_standalone_cli_generates_and_reuses_unique_secret_key(self):
        from config.settings.secret_key import (
            ensure_standalone_secret_key,
            validate_production_secret_key,
        )

        with tempfile.TemporaryDirectory() as tmp_dir:
            with override_env({"SECRET_KEY": None}):
                first_key = ensure_standalone_secret_key(tmp_dir)
                self.assertEqual(environ.get("SECRET_KEY"), first_key)
                self.assertEqual(validate_production_secret_key(first_key), first_key)

                # Clear env var to verify persistence across CLI invocations
                environ.pop("SECRET_KEY", None)
                second_key = ensure_standalone_secret_key(tmp_dir)
                self.assertEqual(second_key, first_key)

            with override_env({"SECRET_KEY": VALID_TEST_SECRET_KEY}):
                self.assertEqual(ensure_standalone_secret_key(tmp_dir), VALID_TEST_SECRET_KEY)

    def test_docker_files_do_not_embed_placeholder_secret_key(self):
        repo_root = Path(settings.BASE_DIR).parent
        dockerfile = repo_root / "docker" / "Dockerfile"
        compose_prod = repo_root / "docker" / "docker-compose.prod.yml"
        if dockerfile.is_file():
            content = dockerfile.read_text(encoding="utf-8")
            self.assertNotIn(LEGACY_DOCKER_SECRET_KEY, content)
            self.assertNotIn(LEGACY_DEFAULT_SECRET_KEY, content)
        if compose_prod.is_file():
            compose_content = compose_prod.read_text(encoding="utf-8")
            self.assertIn("SECRET_KEY:", compose_content)


@contextmanager
def override_env(values: Dict[str, Optional[str]]):
    previous = {key: environ.get(key) for key in values}
    try:
        for key, value in values.items():
            if value is None:
                environ.pop(key, None)
            else:
                environ[key] = value
        yield
    finally:
        for key, old_value in previous.items():
            if old_value is None:
                environ.pop(key, None)
            else:
                environ[key] = old_value
        sys.modules.pop("config.settings.production", None)
        reload(settings)


@contextmanager
def setenv(key, value):
    environ[key] = value
    reload(settings)
    yield
    del environ[key]
