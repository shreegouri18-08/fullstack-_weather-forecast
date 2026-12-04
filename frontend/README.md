# React Weather Forecast Frontend

1. Make sure the Express backend is running at `http://localhost:5000` (loopback only).
2. Open a terminal in this folder, run `npm install`, then `npm run dev`.
3. Open `http://localhost:3000`. The Vite dev and preview servers bind to `127.0.0.1`,
   so other devices on your network cannot access them.

The frontend uses `VITE_API_URL` from `.env` to connect to the backend. Authentication
uses an HttpOnly session cookie; do not store session tokens in browser local storage.
