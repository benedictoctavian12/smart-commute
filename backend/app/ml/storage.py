import os
import shutil
import threading
from pathlib import Path

BUNDLED_ML_DIR = Path(__file__).resolve().parent
BUNDLED_DATA_DIR = BUNDLED_ML_DIR / "data"
BUNDLED_ARTIFACTS_DIR = BUNDLED_ML_DIR / "artifacts"
VERCEL_STORAGE_ROOT = Path("/tmp/smart_commute_data")
_COPY_LOCK = threading.Lock()


def is_vercel_env() -> bool:
    """Return True when running inside Vercel serverless environment."""
    return bool(os.environ.get("VERCEL"))


def get_data_dir() -> Path:
    """Return the active directory for ML datasets (ephemeral /tmp on Vercel, bundled locally)."""
    return (VERCEL_STORAGE_ROOT / "data") if is_vercel_env() else BUNDLED_DATA_DIR


def get_artifacts_dir() -> Path:
    """Return the active directory for ML artifacts (ephemeral /tmp on Vercel, bundled locally)."""
    return (VERCEL_STORAGE_ROOT / "artifacts") if is_vercel_env() else BUNDLED_ARTIFACTS_DIR


def resolve_read_path(category: str, filename: str) -> Path:
    """
    Resolve a file path for reading.
    On Vercel, check /tmp/smart_commute_data/<category>/<filename> first,
    then fall back to the bundled file under backend/app/ml/<category>/<filename>.
    """
    if is_vercel_env():
        tmp_path = VERCEL_STORAGE_ROOT / category / filename
        if tmp_path.exists():
            return tmp_path
    return BUNDLED_ML_DIR / category / filename


def resolve_write_path(category: str, filename: str, copy_if_missing: bool = True) -> Path:
    """
    Resolve a writable file path.
    On Vercel, ensure /tmp/smart_commute_data/<category> exists and seed the initial
    bundled file into /tmp atomically if it does not exist there yet.
    """
    if is_vercel_env():
        target_dir = VERCEL_STORAGE_ROOT / category
        target_dir.mkdir(parents=True, exist_ok=True)
        target_path = target_dir / filename
        if copy_if_missing and not target_path.exists():
            source_path = BUNDLED_ML_DIR / category / filename
            with _COPY_LOCK:
                if not target_path.exists() and source_path.exists():
                    tmp_copy = target_dir / f".{filename}.{threading.get_ident()}.seed.tmp"
                    shutil.copy2(source_path, tmp_copy)
                    os.replace(tmp_copy, target_path)
        return target_path

    target_dir = BUNDLED_ML_DIR / category
    target_dir.mkdir(parents=True, exist_ok=True)
    return target_dir / filename


def resolve_data_read_path(filename: str) -> Path:
    """Resolve a dataset CSV path for reading."""
    return resolve_read_path("data", filename)


def resolve_data_write_path(filename: str, copy_if_missing: bool = True) -> Path:
    """Resolve a dataset CSV path for writing."""
    return resolve_write_path("data", filename, copy_if_missing=copy_if_missing)


def resolve_artifact_read_path(filename: str) -> Path:
    """Resolve a model/metadata artifact path for reading."""
    return resolve_read_path("artifacts", filename)


def resolve_artifact_write_path(filename: str, copy_if_missing: bool = True) -> Path:
    """Resolve a model/metadata artifact path for writing."""
    return resolve_write_path("artifacts", filename, copy_if_missing=copy_if_missing)
