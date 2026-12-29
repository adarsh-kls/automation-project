# Placement Compass

A centralized college placement management and automation platform built with the MERN stack (MongoDB, Express.js, React.js, Node.js).

## Tech Stack

- **Frontend:** React (Vite), JavaScript (JSX), Tailwind CSS, React Router DOM, Axios
- **Backend:** Node.js, Express.js (ES Modules), Mongoose
- **Database:** MongoDB (Local or MongoDB Atlas)

## Project Structure

```text
placement-compass/
├── client/          # React + Vite frontend
├── server/          # Node.js + Express + Mongoose backend
├── docs/            # Project documentation
├── .gitignore
└── README.md
```

## Getting Started (Phase 1)

### 1. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and set your `MONGO_URI` (local MongoDB or MongoDB Atlas).

### 2. Start the Backend

```bash
cd server
npm install
npm run dev
```

Health check endpoint: `http://localhost:5000/api/health`

### 3. Start the Frontend

```bash
cd client
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`
