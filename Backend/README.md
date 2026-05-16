# Task Manager Backend

Node.js + Express backend with MongoDB and Mongoose.

## What is in place

- Step 1: Stack selected as `Node.js + Express + MongoDB`
- Step 2: Backend project structure scaffolded
- Step 3: Core data models created for `User` and `Task`
- Step 4: Authentication foundation added with register, login, JWT, and password hashing
- Step 5: User CRUD routes added with admin restrictions and self-access checks
- Step 6: Task CRUD routes added with assignment rules, filtering, sorting, and pagination
- Step 7: PDF document upload, listing, and download support added for tasks
- Step 8: OpenAPI docs added at `/api/docs`

## Structure

```text
Backend/
  src/
    config/
    middleware/
    models/
    routes/
    app.js
    server.js
```

## Data model summary

- `User`
  - `name`
  - `email`
  - `password`
  - `role`
- `Task`
  - `title`
  - `description`
  - `status`
  - `priority`
  - `dueDate`
  - `assignedTo`
  - `createdBy`
  - `documents` up to 3 PDF files

## Auth endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

## User endpoints

- `GET /api/users` - admin only
- `POST /api/users` - admin only
- `GET /api/users/:id` - admin or same user
- `PUT /api/users/:id` - admin or same user
- `DELETE /api/users/:id` - admin only

## Task endpoints

- `GET /api/tasks`
- `POST /api/tasks`
- `GET /api/tasks/:id`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`
- `POST /api/tasks/:id/documents`
- `GET /api/tasks/:id/documents`
- `GET /api/tasks/:id/documents/:documentId`

Task listing supports:
- `page`
- `limit`
- `status`
- `priority`
- `search`
- `assignedTo`
- `createdBy`
- `dueBefore`
- `dueAfter`
- `sortBy`
- `sortOrder`

Document upload notes:
- Only PDF files are allowed
- Up to 3 documents per task
- Uploaded files are stored locally under `uploads/tasks/<taskId>`

## API docs

- Interactive docs: `http://localhost:5000/api/docs`
- OpenAPI JSON: `http://localhost:5000/api/docs/openapi.json`



## Environment variables

- `PORT`
- `MONGODB_URI`
- `NODE_ENV`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`

## Run locally

1. Copy `.env.example` to `.env`
2. Set `MONGODB_URI`
3. Install dependencies
4. Start the server

```bash
npm install
npm run dev
```
