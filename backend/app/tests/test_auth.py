def test_health_check(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_register_login_refresh_and_me(client):
    # Register
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "explorador@hiddenlima.pe",
            "username": "explorador_lima",
            "full_name": "Camila Torres",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    tokens = reg.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens

    # Get /me
    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert me.status_code == 200
    data = me.json()
    assert data["email"] == "explorador@hiddenlima.pe"
    assert data["username"] == "explorador_lima"
    assert "user" in data["roles"]

    # Refresh token rotation
    ref = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert ref.status_code == 200
    new_tokens = ref.json()
    assert new_tokens["refresh_token"] != tokens["refresh_token"]

    # Old refresh token must be revoked
    old_ref = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": tokens["refresh_token"]},
    )
    assert old_ref.status_code == 401

    # Logout
    logout = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": new_tokens["refresh_token"]},
    )
    assert logout.status_code == 204


def test_unauthorized_me(client):
    res = client.get("/api/v1/auth/me")
    assert res.status_code == 401
