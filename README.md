# Gestión de Personal — Proyecto Full Stack (Microservicios + React Native)

Repositorio organizado en dos carpetas principales:

- **`backend/`**: API REST con 3 microservicios independientes en Node.js + Express + PostgreSQL (Supabase), scripts SQL de parametrización, colección de Postman, guías y evidencias ([ver README del backend](backend/README.md)).
- **`frontend/`**: App móvil y web **Almacenamiento de Personas** construida en React Native (Expo Router) con paleta claro/oscuro **Marea**, sesión cifrada con `expo-secure-store`, flujo OAuth 2.0 y descarga de reportes PDF ([ver README del frontend](frontend/README.md)).

> **Nota de despliegue en Render:** Las ramas huérfanas `srv-autenticacion`, `srv-gestion` y `srv-reportes` siguen activas en GitHub para mantener en línea los 3 microservicios desplegados en Render.

## URLs desplegadas

- **Autenticación:** `https://srv-autenticacion-f5zz.onrender.com`
- **Gestión:** `https://srv-gestion-ckkr.onrender.com`
- **Reportes PDF:** `https://srv-reportes-lxci.onrender.com`
