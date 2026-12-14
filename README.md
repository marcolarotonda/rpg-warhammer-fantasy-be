# rpg-warhammer-fantasy-be

[![CI](https://github.com/marcolarotonda/rpg-warhammer-fantasy-be/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/marcolarotonda/rpg-warhammer-fantasy-be/actions/workflows/ci.yml)

Backend of **Warhammer Fantasy Roleplay** for the [RPG Platform](https://github.com/marcolarotonda/rpg-platform): rules (characteristics, skills, talents, careers, weapons and armour, spells, blessings and miracles), character creation and sheets, career changes, initiative. The initiative order is shared live
with every player through Server-Sent Events. Game roles (`master`, `player`) live in this
database.

Fastify, Drizzle ORM, PostgreSQL (database `warhammer`). Port `3003`, routes under `/warhammer/v1`;
every request but the health checks and `/docs` needs an access token of auth-server, verified with its public key (downloaded
from `AUTH_SERVICE_URL` at startup). API documentation (Swagger UI) at `/docs`.
Health checks: `/health/live` and `/health/ready` (also checks the database), outside the API prefix.

## Running it

The whole platform runs from [rpg-platform](https://github.com/marcolarotonda/rpg-platform): `dev/start.sh warhammer` clones this project and
starts it in Docker with the others, with invented demo data (`src/db/demo/`) or, with
`--real`, the real rule data packs. See [dev/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/dev/README.md).
The real rule data is not in this repository: see
[game-data/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/game-data/README.md).

## Commands

| Command                                               |                                                                                                 |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run dev`                                         | server in watch mode (needs the variables of [`.env.example`](.env.example))                    |
| `npm run db:init`                                     | development and demo: migrations, invented demo data with `SEED_DEMO=true` on an empty database |
| `npm run db:generate`                                 | new migration in `drizzle/` from the models in `src/db/schema/`                                 |
| `npm run test:run`                                    | unit and integration tests (integration: PostgreSQL in a container, needs Docker)               |
| `npm run lint`, `npm run format`, `npm run typecheck` |                                                                                                 |
| `npm run build`                                       | compiles to `dist/`                                                                             |

The server applies the pending migrations at startup. `drizzle/0001_group_specialization_triggers.sql` is written by hand: triggers the models can't express. Rules for changing the schema:
[Changing the database schema](https://github.com/marcolarotonda/rpg-platform/blob/main/dev/README.md#changing-the-database-schema).

## Image

The CI publishes `ghcr.io/marcolarotonda/rpg-warhammer-be` on every push to `main` (tags `latest` and
`sha-<commit>`). Deploy: [prod/README.md](https://github.com/marcolarotonda/rpg-platform/blob/main/prod/README.md).
