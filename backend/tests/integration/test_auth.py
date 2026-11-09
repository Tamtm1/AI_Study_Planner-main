"""
Integration tests — Auth endpoints
"""
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.models.student import Parent, Student


@pytest.mark.asyncio
async def test_register_student(client: AsyncClient):
    response = await client.post("/api/v1/auth/register", json={
        "email": "student@test.com",
        "password": "Test1234!",
        "full_name": "Test Student",
        "role": "student",
    })
    assert response.status_code == 201
    data = response.json()
    assert data["success"] is True
    assert "access_token" in data["data"]


@pytest.mark.asyncio
async def test_login(client: AsyncClient):
    # Register first
    await client.post("/api/v1/auth/register", json={
        "email": "login_test@test.com",
        "password": "Test1234!",
        "full_name": "Login Test",
        "role": "student",
    })
    # Then login
    response = await client.post("/api/v1/auth/login", json={
        "email": "login_test@test.com",
        "password": "Test1234!",
    })
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "access_token" in data["data"]


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient):
    response = await client.post("/api/v1/auth/login", json={
        "email": "nobody@test.com",
        "password": "WrongPass",
    })
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_registration_creates_profile_and_refresh_is_not_access_token(client: AsyncClient, db_session):
    response = await client.post("/api/v1/auth/register", json={
        "email": "parent_profile@test.com",
        "password": "Test1234!",
        "full_name": "Parent Profile",
        "role": "parent",
    })
    assert response.status_code == 201
    student_response = await client.post("/api/v1/auth/register", json={
        "email": "student_profile@test.com",
        "password": "Test1234!",
        "full_name": "Student Profile",
        "role": "student",
    })
    assert student_response.status_code == 201
    assert (await db_session.execute(select(Parent))).scalars().first() is not None
    assert (await db_session.execute(select(Student))).scalars().first() is not None
    refresh = response.json()["data"]["refresh_token"]
    me = await client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {refresh}"})
    assert me.status_code == 401


@pytest.mark.asyncio
async def test_email_registration_is_case_insensitive(client: AsyncClient):
    first = await client.post("/api/v1/auth/register", json={
        "email": "CaseCheck@test.com",
        "password": "Test1234!",
        "full_name": "Case Check",
        "role": "parent",
    })
    duplicate = await client.post("/api/v1/auth/register", json={
        "email": "casecheck@test.com",
        "password": "Test1234!",
        "full_name": "Case Check",
        "role": "parent",
    })
    assert first.status_code == 201
    assert duplicate.status_code == 409
