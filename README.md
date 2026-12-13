# Eventora — Event Discovery & Ticket Booking

Eventora is a full-stack event discovery and ticket booking app. Visitors can browse upcoming events and narrow the list by name, venue, category, date, and price. Registered users can reserve seats and manage their bookings; administrators can publish and maintain event listings.

> **Project status:** application and API are implemented. Event listings and booking flows require a reachable MongoDB instance. Run the seed command below to populate a fresh database.

## Contents

- [Product overview](#product-overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Data model and booking guarantees](#data-model-and-booking-guarantees)
- [Repository layout](#repository-layout)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Seed sample events](#seed-sample-events)
- [Administrator setup](#administrator-setup)
- [HTTP API](#http-api)
- [Build and tests](#build-and-tests)
- [Deployment](#deployment)
- [Security notes](#security-notes)
- [Troubleshooting](#troubleshooting)
- [Project notes](#project-notes)

## Product overview

The app is called **Eventora**. Its interface is a responsive single-page app with a warm editorial visual style, event search controls, event cards, authentication dialogs, personal booking history, and an administrator event-management panel. Browsing is public; booking and account-specific pages require sign-in.

## Screenshots

Screenshots below were captured from the app in a local browser. The API was unavailable during capture, so the event feed shows its connection error; follow [Run locally](#run-locally) and [Seed sample events](#seed-sample-events) to see populated event cards.

### Landing page

![Eventora landing page with the ticket illustration and event discovery search](docs/images/eventora-home.png)

### Search and event feed

![Eventora search controls and event feed section](docs/images/eventora-discover.png)

## Features

### Public event discovery

- Browse upcoming, non-archived events without signing in.
- Search event names, venues, categories, or cities with a text query.
- Filter by category, date range, minimum ticket price, and maximum ticket price.
- Validate date and price ranges and include the selected end date through the end of that day.
- View event description, venue, city, date, price, and available inventory.

### Accounts and bookings

- Register and log in with email and password.
- Passwords are hashed with bcrypt before they are stored.
- Authenticated requests use a signed JWT bearer token; the browser keeps the token in session storage.
- Select a ticket quantity and review the total before confirming.
- View booking reference, event, quantity, total, and status in **My bookings**.
- Cancel an eligible upcoming booking; returned tickets are restored to the event inventory.
- Booking records retain the ticket price and total from the time of purchase.

### Event administration

- Create event listings with code, title, venue, category, date/time, price, seat count, and optional city and description.
- Edit upcoming event details and adjust total capacity without reducing capacity below tickets already sold.
- Add seats to upcoming events.
- Archive events while preserving booking history and event references.
- Public registration always creates a regular `USER`; admin access is provisioned separately from the server environment.

## Technology stack

| Area | Tools |
| --- | --- |
| Web client | React 18, TypeScript, Vite, React Router, TanStack React Query, Axios, Lucide React |
| API | Node.js, TypeScript, Express 4 |
| Validation and security | Zod, Helmet, CORS, bcryptjs, JSON Web Tokens |
| Database and ODM | MongoDB, MongoDB Atlas, Mongoose |
| Development and checks | npm workspaces, tsx, Vitest, Supertest, concurrently |
| Hosting configuration | Vercel serverless function configuration |

## Architecture

```mermaid
flowchart LR
    Browser[React + TypeScript SPA] -->|JSON over HTTP; bearer JWT for private routes| API[Express REST API]
    API --> Validation[Zod request validation]
    API --> Auth[JWT authentication and role checks]
    API --> Services[Event and booking rules]
    Services --> Mongo[(MongoDB via Mongoose)]
```

The repository is an npm-workspaces monorepo. `frontend/` contains the Vite application and `backend/` contains the Express API, models, scripts, and API tests. In local development Vite serves the frontend on port 5173 and the API listens on port 5000. The frontend calls `/api` by default; set `VITE_API_BASE_URL` when the API has a different origin. In the Vercel setup, the Express app also serves the compiled frontend assets for a single-origin deployment.

Private endpoints expect `Authorization: Bearer <token>`. Authentication middleware verifies the token and admin middleware restricts event-management endpoints to the `ADMIN` role. The app uses `FRONTEND_URL` as the API CORS allowlist for separate origins.

For a closer look at the core booking behavior, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). For the database walkthrough, see [docs/MONGODB_SETUP.md](docs/MONGODB_SETUP.md).

## Data model and booking guarantees

- **User:** name, normalized unique email, bcrypt password hash, and `USER` or `ADMIN` role.
- **Event:** unique event code, event details, date/time, price, total and available seats, and an archive flag. An event date/category index supports listing queries.
- **Booking:** unique booking reference, user and event references, ticket count, price snapshot, total, status, and timestamps.

Booking uses a MongoDB transaction. It atomically decrements inventory only when enough seats remain and the event is still active and upcoming, then inserts the booking record. This prevents concurrent reservations from overselling the last seats. Cancellation atomically marks the user's confirmed booking as cancelled and restores inventory for an upcoming event. MongoDB transactions require a replica set; MongoDB Atlas provides this for the project setup.

## Repository layout

```text
.
├── backend/
│   ├── api/index.ts             # Vercel function adapter
│   ├── src/
│   │   ├── application.ts       # Express app, middleware, routes, static frontend
│   │   ├── server.ts            # Local API startup and database connection
│   │   ├── middleware/auth.ts   # JWT and role checks
│   │   ├── models/              # User, Event, Booking schemas
│   │   ├── routes/              # Auth, event, booking endpoints
│   │   ├── scripts/             # Sample event and admin seed scripts
│   │   └── app.test.ts          # API tests
│   ├── .env.example             # Backend environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Main page, auth dialogs, search state
│   │   ├── components/          # Event feed, bookings, admin UI
│   │   ├── services/api.ts      # Typed API client
│   │   └── styles.css
│   ├── vite.config.ts
│   └── package.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── MONGODB_SETUP.md
│   └── REQUIREMENTS_CHECKLIST.md
├── package.json                # Workspace commands
└── vercel.json
```

## Run locally

### Prerequisites

- Node.js 20 LTS or newer and npm.
- A MongoDB Atlas database, or a local MongoDB replica set (transactions are used by booking and cancellation).
- Network access from your computer to the database. Atlas setup is described in [docs/MONGODB_SETUP.md](docs/MONGODB_SETUP.md).

### 1. Configure the backend

From the repository root, create the backend environment file:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` and set a valid `MONGODB_URI` and a random `JWT_SECRET` with at least 32 characters. Keep this file private; it is ignored by Git.

### 2. Install dependencies

```powershell
npm install
```

### 3. Start the frontend and backend

```powershell
npm run dev
```

Open **http://localhost:5173**. The API is available at **http://localhost:5000/api** and its health endpoint is **http://localhost:5000/api/health**. The backend connects to MongoDB before listening. If either default port is occupied, stop the other process or configure a free port for the relevant dev server.

The root `dev` script starts both workspaces using `concurrently`. To run them separately:

```powershell
npm run dev -w backend
npm run dev -w frontend
```

### 4. Load demo events

With `backend/.env` configured and the API able to connect to the database, run:

```powershell
npm run seed:events -w backend
```

This seeds eight sample events. It is safe to rerun: existing event codes are left untouched. Dates are generated relative to the day the seed script runs.

## Environment variables

Backend values belong in `backend/.env`. The frontend only needs `VITE_API_BASE_URL` when the API is not at the same origin under `/api`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No | Runtime mode; use `development` locally and `production` when deployed. |
| `PORT` | No | Local API port; defaults to `5000`. |
| `MONGODB_URI` | Yes | MongoDB connection URI for the `eventora` database. |
| `JWT_SECRET` | Yes | Long random signing secret; the server requires at least 32 characters. |
| `JWT_EXPIRES_IN` | No | Token lifetime; defaults to `1d`. |
| `FRONTEND_URL` | No | Allowed frontend origin(s); defaults to `http://localhost:5173`. Multiple comma-separated origins are supported. |
| `ADMIN_EMAIL` | For admin setup | Email address for the administrator provisioned by the seed script. |
| `ADMIN_PASSWORD` | For admin setup | Password for that administrator; must be at least 12 characters for provisioning. |
| `VITE_API_BASE_URL` | No | Frontend API base URL; defaults to `/api`. Configure in the frontend build environment if API origin differs. |

Do not place `MONGODB_URI`, `JWT_SECRET`, or administrator credentials in a `VITE_*` variable. Vite exposes those values to client-side code.

## Administrator setup

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, with an admin password of at least 12 characters, then run:

```powershell
npm run seed:admin -w backend
```

The script provisions the administrator account. There is no public registration path to the `ADMIN` role. Afterward, sign in with that account to access the event management panel.

## HTTP API

All routes are relative to `/api`. JSON request and response bodies are used. Private routes require a bearer JWT; event creation and management require the `ADMIN` role.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check. |
| `POST` | `/auth/register` | Public | Create a regular account and return its token. |
| `POST` | `/auth/login` | Public | Authenticate and return a token. |
| `GET` | `/auth/me` | Signed in | Return the current account. |
| `GET` | `/events` | Public | List upcoming events; supports `q`, `category`, `from`, `to`, `minPrice`, and `maxPrice`. |
| `GET` | `/events/search` | Public | Search alias that redirects to the event listing. |
| `GET` | `/events/:id` | Public | Fetch an active event. |
| `POST` | `/events` | Admin | Create an event. |
| `PUT` | `/events/:id` | Admin | Update event details and/or capacity. |
| `POST` | `/events/:id/add-seats` | Admin | Add inventory to an upcoming event. |
| `DELETE` | `/events/:id` | Admin | Archive an event. |
| `POST` | `/events/:id/book` | Signed in | Reserve a positive number of tickets. |
| `GET` | `/bookings/me` | Signed in | List the current user's bookings. |
| `POST` | `/bookings/:id/cancel` | Signed in | Cancel the current user's upcoming confirmed booking. |

Example public query:

```text
GET /api/events?q=jazz&category=Music&minPrice=10&maxPrice=100
```

## Build and tests

```powershell
npm run build
npm test
```

`build` compiles the backend and creates the production frontend bundle. `test` runs the backend and frontend Vitest suites. API tests use Supertest; tests requiring database transactions need a transaction-capable MongoDB connection, while the route validation and authorization suite can run independently as configured by the tests.

## Deployment

The repository includes a Vercel configuration: `vercel.json` builds the frontend and exposes the Express API through `backend/api/index.ts`. Configure `MONGODB_URI` and `JWT_SECRET` as encrypted deployment environment variables, set `NODE_ENV=production`, and set `FRONTEND_URL` to the deployed origin (and any additional client origins). Ensure the database permits network access from the deployed backend. `VITE_API_BASE_URL` can normally remain unset for the single-origin deployment because the client defaults to `/api`.

See the hosting provider's current Node/Vercel documentation for account and deployment steps. Deployment requires valid database connectivity and secrets at runtime.

## Security notes

- Keep `.env` files, passwords, JWT secrets, and database URIs out of commits and screenshots.
- Use a dedicated MongoDB database user with only the permissions the app needs.
- Restrict Atlas network access to the development/deployment environment where possible.
- Use HTTPS for deployed traffic and configure only trusted frontend origins.
- Public registration creates only regular users; provision administrators with the backend seed script.
- The client stores its session token in `sessionStorage`, so it is cleared when the browser session ends.

## Troubleshooting

| Symptom | Likely cause and action |
| --- | --- |
| `MONGODB_URI is required` | Create `backend/.env` from the example and set the URI. |
| `JWT_SECRET must contain at least 32 characters` | Set a longer random secret in `backend/.env`. |
| API exits before listening | Check MongoDB URI, database credentials, Atlas IP access list, and network access. |
| Event list is empty | Seed sample events; also check that their generated dates are still upcoming. |
| Booking fails despite visible seats | Inventory may have changed concurrently; refresh the listing and try again. |
| Transaction or replica-set error | Use MongoDB Atlas or configure a local MongoDB replica set; standalone local MongoDB does not support multi-document transactions. |
| Browser reports an API/CORS problem | Confirm the API is running and `FRONTEND_URL` matches the frontend origin. |
| Port 5173 or 5000 is occupied | Stop the conflicting process or change the relevant local port configuration. |

## Project notes

- [Architecture notes](docs/ARCHITECTURE.md)
- [MongoDB Atlas setup](docs/MONGODB_SETUP.md)
- [Assessment requirements checklist](docs/REQUIREMENTS_CHECKLIST.md)

This project was developed for an Incubyte internship assessment. The repository's assessment checklist also describes any remaining submission deliverables.
