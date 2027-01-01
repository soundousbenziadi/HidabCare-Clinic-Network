# HidabCare backend

## Requirements

Node.js 22+, PostgreSQL 16+

## Run

1. Create the database user (in psql as postgres):
   `CREATE USER hidab PASSWORD 'hidab' CREATEDB;` then `CREATE DATABASE hidabcare OWNER hidab;`
2. `npm install`
3. Copy `.env.example` to `.env` and set `JWT_SECRET`
4. `npm run db:migrate -- --name init`
5. `npm run db:generate`
6. `npm run db:seed` (erases and reloads the fake data)
7. `npm start`

## Demo accounts (fake)

- staff@hidabcare.com / 1234
- amina@hidabcare.com / 1234

## AI tools used

I used Claude (AI) to help with the backend code.

| File                           | AI help                                     |
| ------------------------------ | ------------------------------------------- |
| `server.js`                    | wrote the code, including the Swagger setup |
| `src/auth.js`, `src/db.js`     | wrote the code                              |
| `src/m1.js`, `src/m1client.js` | wrote the code                              |
| `src/m2.js`                    | wrote the code                              |
| `prisma/schema.prisma`         | wrote the database models                   |
| `prisma/seed.js`               | wrote the fake demo data                    |
| `prisma.config.js`             | wrote the configuration                     |

## My work (Member 4: Backend)

- Set up PostgreSQL and Prisma and ran the database migration.
- Installed and configured the project.
- Added the API documentation (`openapi.yaml`, Swagger at `/api-docs`).
- Tested login for both roles (staff and patient).
- Tested the M1 (patient identity) and M2 (appointments) APIs.
- Tested double-booking prevention: a second booking of the same slot is refused (409).
- Studied the code so I can explain it.
