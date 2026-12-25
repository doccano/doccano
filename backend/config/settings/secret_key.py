import os
import secrets
from pathlib import Path
from typing import Union

from django.core.exceptions import ImproperlyConfigured

MIN_SECRET_KEY_LENGTH = 32
INSECURE_SECRET_KEYS = frozenset(
    {
        "",
        "v8sk33sy82!uw3ty=!jjv5vp7=s2phrzw(m(hrn^f7e_#1h2al",
        "change-me-in-production",
    }
)


def validate_production_secret_key(secret_key: str) -> str:
    stripped = secret_key.strip()
    if (
        not stripped
        or stripped in INSECURE_SECRET_KEYS
        or stripped.startswith("django-insecure-")
        or len(stripped) < MIN_SECRET_KEY_LENGTH
    ):
        raise ImproperlyConfigured(
            "SECRET_KEY must be set to a unique, unpredictable value of at least "
            f"{MIN_SECRET_KEY_LENGTH} characters in production."
        )
    return stripped


def generate_development_secret_key() -> str:
    return f"django-insecure-{secrets.token_urlsafe(50)}"


def ensure_standalone_secret_key(doccano_home: Union[str, os.PathLike[str]]) -> str:
    existing_env = os.environ.get("SECRET_KEY", "").strip()
    if existing_env:
        return existing_env

    home_path = Path(doccano_home)
    home_path.mkdir(parents=True, exist_ok=True)
    key_file = home_path / ".secret_key"

    if key_file.is_file():
        stored = key_file.read_text(encoding="utf-8").strip()
        try:
            validated = validate_production_secret_key(stored)
        except ImproperlyConfigured:
            pass
        else:
            os.environ["SECRET_KEY"] = validated
            return validated

    generated = secrets.token_urlsafe(50)
    try:
        fd = os.open(key_file, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        stored = key_file.read_text(encoding="utf-8").strip()
        try:
            validated = validate_production_secret_key(stored)
        except ImproperlyConfigured:
            fd = os.open(key_file, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                f.write(generated)
            os.environ["SECRET_KEY"] = generated
            return generated
        os.environ["SECRET_KEY"] = validated
        return validated

    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(generated)
    os.environ["SECRET_KEY"] = generated
    return generated
