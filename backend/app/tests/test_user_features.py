from app.seed import seed_initial_data


def test_favorites_collections_routes_and_reviews(client, db_session):
    seed_initial_data(db_session)

    # Register user
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "viajero@hiddenlima.pe",
            "username": "viajero_lima",
            "full_name": "Mateo Quispe",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    places = client.get("/api/v1/places").json()["items"]
    place_1 = places[0]["id"]
    place_2 = places[1]["id"]

    # Favorites
    assert client.post(f"/api/v1/favorites/{place_1}", headers=headers).status_code == 201
    favs = client.get("/api/v1/favorites", headers=headers).json()
    assert len(favs) == 1
    assert favs[0]["id"] == place_1

    # Collections
    col = client.post(
        "/api/v1/collections",
        json={"name": "Mi Lima pendiente", "is_public": True},
        headers=headers,
    )
    assert col.status_code == 201
    col_id = col.json()["id"]
    assert client.post(f"/api/v1/collections/{col_id}/places/{place_1}", headers=headers).status_code == 201

    # Routes
    route = client.post(
        "/api/v1/routes",
        json={"name": "Descubre Barranco", "is_public": True},
        headers=headers,
    )
    assert route.status_code == 201
    route_id = route.json()["id"]
    assert client.post(f"/api/v1/routes/{route_id}/stops", json={"place_id": place_1}, headers=headers).status_code == 201
    r2 = client.post(f"/api/v1/routes/{route_id}/stops", json={"place_id": place_2}, headers=headers)
    assert r2.status_code == 201
    assert r2.json()["total_distance_km"] > 0
    assert r2.json()["estimated_minutes"] > 0

    # Reviews
    rev = client.post(
        f"/api/v1/places/{place_1}/reviews",
        json={"rating": 5, "comment": "Lugar increíble para caminar al atardecer."},
        headers=headers,
    )
    assert rev.status_code == 201
    detail = client.get(f"/api/v1/places/{place_1}").json()
    assert detail["rating_avg"] == 5.0
    assert detail["review_count"] == 1
