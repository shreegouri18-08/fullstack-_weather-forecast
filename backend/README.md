# Express Weather Forecast Backend

## Setup

1. Copy `.env.example` to `.env` if `.env` does not already exist.
2. Set `MONGO_URI` to your MongoDB connection string.
3. Set `JWT_SECRET` to a private, random value of at least 32 bytes. Do not commit `.env`.
4. Run `npm install`, then `npm run dev`.

The API listens on loopback at `http://localhost:5000`, not on your LAN. The React app must be served from
`http://localhost:3000`, or `FRONTEND_URL` must be updated to match.

## Authentication

- `POST /api/auth/register` accepts `fullName`, `email`, `password`, and `confirmPassword`.
- `POST /api/auth/login` verifies a registered MongoDB user and sets an HttpOnly,
  SameSite session cookie.
- `POST /api/auth/logout` clears the session cookie.
- `GET /api/auth/profile` requires a valid session cookie.
- Passwords are hashed with bcrypt before they are stored.
