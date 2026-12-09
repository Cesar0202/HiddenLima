# Arquitectura de HiddenLima

## Visión General
HiddenLima sigue una arquitectura modular desacoplada en tres clientes/servicios principales:
1. **Backend (`backend/app/modules/*`):** FastAPI organizado por dominios (`auth`, `users`, `districts`, `categories`, `places`, `favorites`, `collections`, `routes`, `reviews`, `community`, `reports`, `admin`).
2. **Base de datos:** PostgreSQL 16 + PostGIS 3.4 para consultas geográficas y persistencia relacional.
3. **App Móvil (`mobile/`):** Flutter con Riverpod para estado, GoRouter para navegación de 5 pestañas y `flutter_map` + OpenStreetMap para mapas interactivos.
4. **Panel Administrativo (`admin/`):** React + TypeScript + Vite + TanStack Query conectado al backend con autenticación JWT y validación de rol `admin`.
