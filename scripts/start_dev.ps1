# HiddenLima - Script de inicio rápido (desarrollo local)
# Ejecutar desde la raíz del proyecto: .\scripts\start_dev.ps1

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot

Write-Host "1. Levantando PostgreSQL + PostGIS con Docker..." -ForegroundColor Green
docker compose -f "$RootDir\infrastructure\docker-compose.yml" up -d

Write-Host "2. Esperando a que la base de datos esté lista..." -ForegroundColor Yellow
Start-Sleep -Seconds 4

Write-Host "3. Creando tablas y cargando catálogo inicial de Lima (43 distritos + lugares)..." -ForegroundColor Green
$BackendPython = "$RootDir\backend\.venv\Scripts\python.exe"
if (-Not (Test-Path $BackendPython)) {
    Write-Host "Creando entorno virtual .venv en backend..." -ForegroundColor Yellow
    python -m venv "$RootDir\backend\.venv"
    & "$RootDir\backend\.venv\Scripts\pip.exe" install -r "$RootDir\backend\requirements.txt"
}

& $BackendPython -c "import sys; sys.path.insert(0, r'$RootDir\backend'); from app.core.database import Base, engine, SessionLocal; from app.seed import seed_initial_data; Base.metadata.create_all(bind=engine); db = SessionLocal(); seed_initial_data(db); db.close(); print('Base de datos inicializada y poblada.')"

Write-Host "4. Iniciando Backend FastAPI en http://localhost:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir\backend'; .\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000"

Write-Host "5. Iniciando Panel Admin React en http://localhost:5173 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootDir\admin'; npm run dev"

Write-Host ""
Write-Host "HiddenLima está corriendo:" -ForegroundColor Cyan
Write-Host "  - API Docs (Swagger): http://localhost:8000/api/v1/docs"
Write-Host "  - Panel Admin Web:    http://localhost:5173"
Write-Host "  - App Móvil Flutter:  cd mobile; flutter pub get; flutter run"
