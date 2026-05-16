# Task Manager Assignment

Full-stack task management app built for the FSD intern assignment.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB
- File storage: Local disk
- Auth: JWT

## What is included

- User registration, login, and JWT auth
- Role-based user management
- Task CRUD with filtering, sorting, and pagination
- PDF document upload, listing, and download per task
- Interactive API docs at `/api/docs`
- React frontend with protected routes and task/user screens
- Docker setup for one-command startup

## Repository Layout

- `Backend/` - API server, models, controllers, routes, tests, and docs
- `Frontend/` - React app and UI
- `docker-compose.yml` - MongoDB, backend, and frontend services

## Run with Docker

From the repo root:

```bash
docker compose up --build
```

Then open:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5001`

## API docs

- Local dev Swagger UI: `http://localhost:5000/api/docs`
- Local dev OpenAPI JSON: `http://localhost:5000/api/docs/openapi.json`
- Docker Swagger UI: `http://localhost:5001/api/docs`
- Docker OpenAPI JSON: `http://localhost:5001/api/docs/openapi.json`

## Local Development

Backend:

```bash
cd Backend
npm install
npm run dev
```

Frontend:

```bash
cd Frontend
npm install
npm run dev
```

## Tests

Backend tests:

```bash
cd Backend
npm test
```

## Environment Variables

Backend:
- `PORT`
- `MONGODB_URI`
- `NODE_ENV`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`

Frontend:
- `VITE_API_URL`

## Notes

- Tasks support filtering, sorting, pagination, and PDF document attachments.
- Users have role-based access (`user`, `admin`).
- The frontend includes login/register, dashboard, task management, and user management screens.
