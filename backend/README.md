# Backend — Supermarket API

NestJS (monolito modular) + PostgreSQL. Acceso a datos con `pg`, repositorios y SQL parametrizado (sin ORM).

## Ejecutar (requiere Node 20+, pnpm y Docker Desktop abierto)
```bash
pnpm install
pnpm dev          # PostgreSQL + migraciones + datos (si está vacía) + API en http://localhost:3001/api
```
Swagger en `/api/docs`. Pruebas: `pnpm test`. Variables opcionales: ver `.env.example`.

`db:setup` borra y recrea el esquema `public`. Para aplicar migraciones nuevas sin perder datos: `pnpm db:migrate`.

### Conectar TablePlus
Host `localhost` · Port `5433` · User `supermarket` · Password `supermarket_dev` · Database `supermarket`.

## Estructura
```
src/modules/<dominio>/   controller · service · repository · dto
src/common/              filtros de período, builder de WHERE parametrizado, constantes
src/database/            pool pg, runner de migraciones, seed
database/migrations/     SQL versionado (001 esquema, 002 catálogos)
docker-compose.yml       PostgreSQL de desarrollo
```

## Solo lectura
La API expone únicamente `GET`: no hay endpoints de escritura ni autenticación. Las consultas usan SQL parametrizado
y los DTOs validan filtros (`whitelist` + `forbidNonWhitelisted`). Si se publica fuera de una red local, protegerla
detrás de un proxy/VPN.

Referencia de endpoints: Swagger en `/api/docs` .
