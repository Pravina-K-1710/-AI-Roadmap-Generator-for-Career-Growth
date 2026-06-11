# AI Roadmap Generator for Career Growth

A full-stack web application built with Next.js, TypeScript, Node.js, Express, and PostgreSQL. The app generates adaptive AI-powered learning roadmaps for career growth in AI, featuring personalized milestones, weekly tasks, project recommendations, and an RPG-style progress tracker.

## Features

- Authentication (signup/login)
- Goal selection for AI careers
- Dynamic personalized roadmap and weekly tasks
- Recommended projects and progress tracking
- Adaptive roadmap updates based on progress
- AI-powered roadmap generation via OpenAI
- PDF/CSV export support instructions
- Responsive modern UI with Tailwind CSS

## Folder structure

- `frontend/`: Next.js + TypeScript UI
- `backend/`: Node.js + TypeScript API
- `backend/src/schema.sql`: PostgreSQL schema

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL
- OpenAI API key

### 1. Configure environment

Copy the example env files and update the values:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Initialize the database

Create the database and run the schema:

```bash
psql "$DATABASE_URL" -f backend/src/schema.sql
```

### 3. Install dependencies

On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked by execution policy.

```powershell
cd backend
npm.cmd install
cd ../frontend
npm.cmd install
```

### 4. Run the backend API

```powershell
cd backend
npm.cmd run dev
```

### 5. Run the frontend

```bash
cd frontend
npm run dev
```

### 6. Open the app

Visit: `http://localhost:3000`

## Frontend link

Run the frontend locally and open:

`http://localhost:3000`

## Environment variables

Set the following values:

- `OPENAI_API_KEY`
- `JWT_SECRET`
- `DATABASE_URL`
- `NEXT_PUBLIC_API_URL`

## Deployment

The app is designed for a split deployment:

- Frontend: Vercel, with the `frontend/` folder as the project root.
- Backend: Render, using [render.yaml](render.yaml).

After deployment, set these production values:

- `API_BASE_URL` in the frontend to your Render backend URL.

If you are deploying the full app, the first live link you will use is the Vercel frontend URL. The frontend will then call the Render backend through the Next.js rewrite configured from `API_BASE_URL`.

- `API_BASE_URL`

- The backend uses the OpenAI API for roadmap generation.
- The app stores user progress and adapts learning plans over time.
- The `frontend` and `backend` are separate projects for easy maintenance.
