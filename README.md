# Campusly — College Management System

A full-stack college administration app for staff to manage student records, courses, and course enrollments. The frontend is React + Vite, the REST API is Node.js + Express, and PostgreSQL stores the data.

## Features

- Staff sign-in with hashed passwords and expiring JWT sessions.
- Dashboard with live campus totals and recent enrollments.
- Searchable student directory, including department, year, and enrollment status.
- Course catalog with instructor, credits, and enrollment counts.
- Enrollment creation and removal, with duplicate-term enrollment protection.
- Responsive interface for desktop and mobile.
- PostgreSQL schema initialized automatically by the API.

## Run locally

Requirements: Node.js 20+ and Docker with Compose.

1. Copy `.env.example` to `.env`. Set a unique `JWT_SECRET` of at least 32 characters, an administrator email, and an administrator password of at least 12 characters.
2. Start the database: `docker compose up -d db`
3. Install dependencies: `npm install`
4. Start the API and frontend: `npm run dev`
5. Open [http://localhost:5173](http://localhost:5173) and sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.

The API creates the tables and initial administrator on first startup. The database data is stored in the `college_data` Docker volume.

## Host the frontend on GitHub Pages

The `Deploy to GitHub Pages` workflow builds and publishes the frontend whenever changes are pushed to `main`. In the repository settings, enable Pages with **Build and deployment → Source → GitHub Actions**. The first deployment will publish the site at `https://harisragul100.github.io/College/`.

GitHub Pages only hosts static files; it cannot run the Express API or PostgreSQL. Until a backend is hosted, the page displays a setup notice and sign-in is unavailable. Once the API is deployed, add a repository Actions variable named `API_BASE_URL` with the API origin (for example, `https://api.example.com`, without a trailing slash), then rerun the Pages workflow. Configure the API's `CLIENT_ORIGIN` to `https://harisragul100.github.io` and set its production database and secret environment variables.

## Production build

Run `npm run build` to build the frontend. Set `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the server environment, then run `npm start` to start the API. Serve the built `client/dist` directory from a static web server and proxy `/api` requests to the API. Set `CLIENT_ORIGIN` to the frontend origin(s), separated by commas, when they are not served from `http://localhost:5173`.

## API

All endpoints except health check and sign-in require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API and database health |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/dashboard` | Dashboard totals and recent enrollments |
| GET, POST | `/api/students` | List and create students |
| DELETE | `/api/students/:id` | Remove a student and their enrollments |
| GET, POST | `/api/courses` | List and create courses |
| DELETE | `/api/courses/:id` | Remove a course and its enrollments |
| GET, POST | `/api/enrollments` | List and create enrollments |
| DELETE | `/api/enrollments/:id` | Remove an enrollment |

Use HTTPS and a strong, unique `JWT_SECRET` in production. Do not commit `.env` or use the sample database password outside local development.
