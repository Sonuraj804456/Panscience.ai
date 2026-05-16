# Task Manager Frontend

React + Vite frontend for the task manager assignment.

## What is in place

- Login and register screens
- Protected routes
- Role-gated users page
- Dashboard, tasks, and users layout
- Task detail/edit view
- API helper and auth context
- Backend integration via `VITE_API_URL`

## Setup

1. Copy `.env.example` to `.env`
2. Set `VITE_API_URL`
3. Install dependencies
4. Run the dev server

```bash
npm install
npm run dev
```

## Notes

- The frontend expects the backend at `http://localhost:5000` for local development.
- When running through Docker, the app is served from `http://localhost:3000`.
