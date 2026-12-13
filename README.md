# Eventora

Eventora is a full-stack event discovery and ticket booking application. This repository is being developed for the Incubyte internship assessment using React, TypeScript, Express, and MongoDB Atlas.

## Requirements

- Node.js 20 LTS or newer and npm
- MongoDB Atlas account (or local MongoDB)

## Run locally

1. Follow [MongoDB Atlas setup](docs/MONGODB_SETUP.md) and create `backend/.env` from `backend/.env.example`.
2. Install dependencies with `npm install`.
3. Start both apps with `npm run dev`.
4. Frontend: http://localhost:5173. API: http://localhost:5000/api.

More project notes are in [`docs/`](docs/).

## Demo events

After setting `backend/.env`, load the realistic sample events with `npm run seed:events -w backend`. The seed is safe to rerun: it inserts missing event codes and preserves existing events and their inventory. Dates are generated relative to the day the script runs.
