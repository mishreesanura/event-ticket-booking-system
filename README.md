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

## My AI Usage

I used ChatGPT/Codex as an AI development assistant during this assessment to inspect the brief, scaffold the workspaces, draft MongoDB and deployment documentation, implement API and UI features, and troubleshoot TypeScript and Vercel issues. I remained responsible for product decisions, local credentials, and reviewing the generated changes. The assistant reduced repetitive implementation and debugging work, while database and deployment verification still require manual checks. The complete unedited conversation history must be submitted under `prompts/` according to the assessment instructions.

## Demo events

After setting `backend/.env`, load the realistic sample events with `npm run seed:events -w backend`. The seed is safe to rerun: it inserts missing event codes and preserves existing events and their inventory. Dates are generated relative to the day the script runs.

## Admin access

Public event browsing does not require an account. Sign in or create a regular account to book tickets. To enable the event management panel, add `ADMIN_EMAIL` and `ADMIN_PASSWORD` to `backend/.env` (`ADMIN_PASSWORD` must be at least 12 characters), then run `npm run seed:admin -w backend`. The command provisions that administrator; public registration never grants admin privileges.
