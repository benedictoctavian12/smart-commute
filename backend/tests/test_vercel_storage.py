from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app
from app.middlewares.rate_limiter import reset_rate_limiter
from app.ml import storage
from app.ml.congestion.weather_fetcher import _generate_fallback_weather_history


def _snapshot_tree(directory):
    return {
        p.name: (p.stat().st_mtime_ns, p.stat().st_size)
        for p in sorted(directory.iterdir())
        if p.is_file()
    }


def test_local_storage_paths_use_bundled_directories(monkeypatch):
    monkeypatch.delenv("VERCEL", raising=False)

    assert storage.is_vercel_env() is False
    assert storage.get_data_dir() == storage.BUNDLED_DATA_DIR
    assert storage.get_artifacts_dir() == storage.BUNDLED_ARTIFACTS_DIR
    assert storage.resolve_data_read_path("delay_dataset.csv") == storage.BUNDLED_DATA_DIR / "delay_dataset.csv"
    assert storage.resolve_data_write_path("delay_dataset.csv") == storage.BUNDLED_DATA_DIR / "delay_dataset.csv"
    assert storage.resolve_artifact_read_path("commute_model.joblib") == storage.BUNDLED_ARTIFACTS_DIR / "commute_model.joblib"
    assert storage.resolve_artifact_write_path("commute_model.joblib") == storage.BUNDLED_ARTIFACTS_DIR / "commute_model.joblib"


def test_vercel_storage_prefers_tmp_and_seeds_bundled_files(monkeypatch, tmp_path):
    tmp_root = tmp_path / "smart_commute_data"
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(storage, "VERCEL_STORAGE_ROOT", tmp_root)

    assert storage.is_vercel_env() is True
    assert storage.get_data_dir() == tmp_root / "data"
    assert storage.get_artifacts_dir() == tmp_root / "artifacts"

    # Before any write, reads fall back to bundled files
    assert storage.resolve_data_read_path("delay_dataset.csv") == storage.BUNDLED_DATA_DIR / "delay_dataset.csv"
    assert storage.resolve_artifact_read_path("commute_model.joblib") == storage.BUNDLED_ARTIFACTS_DIR / "commute_model.joblib"

    # First write creates /tmp/smart_commute_data/data and copies the bundled file
    write_csv = storage.resolve_data_write_path("delay_dataset.csv")
    assert write_csv == tmp_root / "data" / "delay_dataset.csv"
    assert write_csv.exists()
    assert write_csv.stat().st_size == (storage.BUNDLED_DATA_DIR / "delay_dataset.csv").stat().st_size

    # Subsequent reads prefer /tmp over bundled
    assert storage.resolve_data_read_path("delay_dataset.csv") == write_csv


def test_retrain_and_health_endpoints_write_only_to_tmp_on_vercel(monkeypatch, tmp_path):
    reset_rate_limiter()
    tmp_root = tmp_path / "smart_commute_data"
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setattr(storage, "VERCEL_STORAGE_ROOT", tmp_root)

    bundled_data_before = _snapshot_tree(storage.BUNDLED_DATA_DIR)
    bundled_artifacts_before = _snapshot_tree(storage.BUNDLED_ARTIFACTS_DIR)

    fallback_weather = _generate_fallback_weather_history(past_days=3)

    with (
        patch("app.ml.congestion.dataset_store.fetch_open_meteo_historical_weather", return_value=fallback_weather),
        patch("app.ml.air_quality.aq_store.fetch_open_meteo_historical_weather", return_value=fallback_weather),
        patch("app.ml.air_quality.aq_store.fetch_open_meteo_air_quality", return_value={}),
    ):
        with TestClient(app) as client:
            retrain_resp = client.post("/api/ml/retrain")
            health_resp = client.get("/api/health")
            status_resp = client.get("/api/ml/status")

    assert retrain_resp.status_code == 200
    retrain_body = retrain_resp.json()
    assert retrain_body["active_models_count"] == 3

    assert health_resp.status_code == 200
    health_body = health_resp.json()
    assert health_body["status"] == "healthy"
    assert health_body["all_models_ready"] is True
    assert health_body["all_datasets_ready"] is True

    assert status_resp.status_code == 200
    assert status_resp.json()["active_models_count"] == 3

    for csv_name in ("traffic_dataset.csv", "air_quality_dataset.csv", "delay_dataset.csv"):
        tmp_csv = tmp_root / "data" / csv_name
        assert tmp_csv.exists() and tmp_csv.stat().st_size > 0

    for artifact_name in (
        "commute_model.joblib",
        "model_metadata.json",
        "air_quality_model.joblib",
        "air_quality_metadata.json",
        "delay_classifier.joblib",
        "delay_metadata.json",
    ):
        tmp_artifact = tmp_root / "artifacts" / artifact_name
        assert tmp_artifact.exists() and tmp_artifact.stat().st_size > 0

    # Bundled read-only directories must remain untouched
    assert _snapshot_tree(storage.BUNDLED_DATA_DIR) == bundled_data_before
    assert _snapshot_tree(storage.BUNDLED_ARTIFACTS_DIR) == bundled_artifacts_before
