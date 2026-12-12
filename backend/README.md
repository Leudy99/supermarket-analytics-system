# Backend — Supermarket API

NestJS (monolito modular) + PostgreSQL. Acceso a datos con `pg`, repositorios y SQL parametrizado (sin ORM).

## Puesta en marcha
```bash
cp .env.example .env
# genera el secreto JWT y pégalo en JWT_SECRET:
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
npm install
npm run db:up        # docker compose: PostgreSQL 16 en localhost:5433
npm run db:setup     # DROP/CREATE del esquema + migraciones + seed (solo desarrollo)
npm run start:dev    # API en http://localhost:3001/api · Swagger en /api/docs
npm test             # pruebas unitarias (vitest)
```
`db:setup` borra y recrea el esquema `public`. Para aplicar migraciones nuevas sin perder datos: `npm run db:migrate`.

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

## Seguridad
- JWT (`JWT_SECRET` ≥ 32 caracteres; la API no arranca sin él), guard global y roles `ADMIN`/`MANAGER`/`CASHIER`.
- Contraseñas con bcrypt; bloqueo temporal tras 5 intentos fallidos; respuesta de login sin distinguir usuario/clave.
- DTOs con `whitelist` + `forbidNonWhitelisted`; SQL siempre parametrizado; el usuario de cada operación sale del token.
- Secretos solo por variables de entorno (`.env` está en `.gitignore`).

Referencia de endpoints: [../docs/api.md](../docs/api.md).
