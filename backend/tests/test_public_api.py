def test_health_reports_ai_unconfigured(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["ai_configured"] is False


def test_verified_national_emergency_data_has_sources(client):
    response = client.get("/api/v1/emergency")
    assert response.status_code == 200
    items = response.json()["items"]
    assert any(item["phone_number"] == "112" and item["verification_status"] == "verified" for item in items)
    assert all(item["official_url"].startswith("https://") for item in items)


def test_helpline_search_and_filters(client):
    response = client.get("/api/v1/helplines", params={"q": "child", "category": "Child safety", "state": "West Bengal"})
    assert response.status_code == 200
    assert any(item["phone_number"] == "1098" for item in response.json()["items"])


def test_issue_based_agency_finder_matches_consumer_topic(client):
    response = client.get("/api/v1/agencies", params={"issue": "online shopping refund"})
    assert response.status_code == 200
    assert any(item["slug"] == "national-consumer-helpline" for item in response.json()["items"])


def test_lawyer_directory_has_no_invented_people(client):
    response = client.get("/api/v1/lawyers")
    assert response.status_code == 200
    assert response.json()["items"] == []


def test_ai_failure_is_explicit_without_credentials(client):
    response = client.post("/api/v1/ai/chat", json={"messages": [{"role": "user", "content": "What is a fundamental right?"}], "language": "en"})
    assert response.status_code == 503
    assert "not configured" in response.json()["detail"].lower()


def test_admin_requires_authentication(client):
    response = client.get("/api/v1/admin/dashboard")
    assert response.status_code == 401
