from app.modules.users.models import Role, User, UserRole


def test_community_and_admin_permissions(client, db_session):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "comunidad@hiddenlima.pe",
            "username": "comunidad_lima",
            "full_name": "Lucía Paredes",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    user_headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # Create post, comment, reaction
    post = client.post("/api/v1/posts", json={"content": "Atardecer en Barranco"}, headers=user_headers)
    assert post.status_code == 201
    post_id = post.json()["id"]

    assert client.post(f"/api/v1/posts/{post_id}/comments", json={"content": "Hermoso"}, headers=user_headers).status_code == 201
    assert client.post(f"/api/v1/posts/{post_id}/reactions", headers=user_headers).status_code == 201

    # Non-admin cannot access /admin/dashboard
    assert client.get("/api/v1/admin/dashboard", headers=user_headers).status_code == 403

    # Grant admin role and verify /admin/dashboard
    user = db_session.query(User).filter(User.email == "comunidad@hiddenlima.pe").first()
    admin_role = Role(name="admin", description="Admin")
    db_session.add(admin_role)
    db_session.flush()
    db_session.add(UserRole(user_id=user.id, role_id=admin_role.id))
    db_session.commit()

    dash = client.get("/api/v1/admin/dashboard", headers=user_headers)
    assert dash.status_code == 200
    assert dash.json()["total_posts"] == 1
