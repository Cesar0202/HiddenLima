# HiddenLima

> **Descubre lo que Lima esconde.**  
> **Estado:** MVP (Producto Mínimo Viable) funcional — plataforma de exploración urbana para Lima Metropolitana: aplicación móvil en Flutter, API REST en FastAPI + PostgreSQL/PostGIS y panel administrativo en React + TypeScript.

## Estructura del Monorrepositorio

```text
hiddenlima/
├── mobile/          # App móvil Flutter (Riverpod, GoRouter, Dio, flutter_map)
├── backend/         # API REST FastAPI + SQLAlchemy + PostGIS + Pytest
├── admin/           # Panel administrativo React + TypeScript + Vite
├── infrastructure/  # Docker Compose (PostgreSQL 16 + PostGIS 3.4)
├── docs/            # Documentación técnica y arquitectura
└── .env.example     # Variables de entorno de ejemplo
```

## Inicio Rápido

### 1. Base de datos (PostgreSQL + PostGIS)
```bash
cd infrastructure
docker compose up -d
```

### 2. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Documentación OpenAPI disponible en `http://localhost:8000/api/v1/docs`.

### 3. Pruebas automatizadas
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 4. Panel Administrativo (React + Vite)
```bash
cd admin
npm install
npm run dev
```

### 5. App Móvil (Flutter)
```bash
cd mobile
flutter pub get
flutter run
```
