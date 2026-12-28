"""Backend tests for MillCamera download endpoints (/api/download/info, /api/download/windows)."""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://mill-camera-wall--9yq2hq29.preview.emergentagent.com').rstrip('/')


@pytest.fixture
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


class TestDownloadInfo:
    def test_download_info_available(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/download/info", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "available" in data and "sizeMB" in data
        assert data["available"] is True
        assert isinstance(data["sizeMB"], int)
        assert data["sizeMB"] > 0
        print(f"download/info: {data}")


class TestDownloadWindows:
    def test_download_windows_headers(self, api_client):
        # Use a ranged request so we don't pull the whole ~174MB file.
        r = api_client.get(
            f"{BASE_URL}/api/download/windows",
            headers={"Range": "bytes=0-1023"},
            stream=True,
            timeout=60,
        )
        try:
            assert r.status_code in (200, 206)
            ctype = r.headers.get("content-type", "")
            assert "zip" in ctype or "octet-stream" in ctype, f"unexpected content-type: {ctype}"
            # read a small chunk to verify it is a zip (starts with PK)
            chunk = next(r.iter_content(chunk_size=4), b"")
            assert chunk.startswith(b"PK"), f"not a zip signature: {chunk!r}"
            print(f"download/windows status={r.status_code} ctype={ctype} sig={chunk!r}")
        finally:
            r.close()


class TestRootApi:
    def test_root(self, api_client):
        r = api_client.get(f"{BASE_URL}/api/", timeout=15)
        assert r.status_code == 200
        assert r.json().get("message") == "Hello World"
