# Backend — Supermarket API

NestJS (monolito modular) + PostgreSQL. Acceso a datos con `pg`, repositorios y SQL parametrizado (sin ORM).

## Puesta en marcha (requiere Node 20+ y pnpm)
```bash
cp .env.example .env
pnpm install
pnpm db:up        # docker compose: PostgreSQL 16 en localhost:5433
pnpm db:setup     # DROP/CREATE del esquema + migraciones + seed (solo desarrollo)
pnpm start:dev    # API en http://localhost:3001/api · Swagger en /api/docs
pnpm test             # pruebas unitarias (vitest)
```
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
