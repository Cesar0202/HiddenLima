from app.seed import seed_initial_data


def test_seed_and_catalog_endpoints(client, db_session):
    seed_initial_data(db_session)

    # Districts (43 Lima Metropolitana)
    d_res = client.get("/api/v1/districts")
    assert d_res.status_code == 200
    assert len(d_res.json()) == 43

    # Categories (9 initial)
    c_res = client.get("/api/v1/categories")
    assert c_res.status_code == 200
    assert len(c_res.json()) == 9

    # Places list & search
    p_res = client.get("/api/v1/places?q=Barranco")
    assert p_res.status_code == 200
    data = p_res.json()
    assert data["total"] >= 1
    assert any(item["slug"] == "bajada-de-banos" for item in data["items"])

    # Featured
    f_res = client.get("/api/v1/places/featured")
    assert f_res.status_code == 200
    assert len(f_res.json()) >= 1

    # Nearby (Barranco coordinates)
    n_res = client.get("/api/v1/places/nearby?lat=-12.1492&lng=-77.0219&radius_km=5")
    assert n_res.status_code == 200
    assert len(n_res.json()) >= 1

    # Detail & view_count increment
    place_id = data["items"][0]["id"]
    detail_res = client.get(f"/api/v1/places/{place_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["view_count"] == 1
