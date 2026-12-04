# Weather Forecast Application — React + Node.js + MongoDB

This workspace now contains a complete MERN weather application while the older Java files remain untouched.

## Folder structure

```text
weatherforecast/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/auth.js
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/pages/
    ├── src/services/api.js
    ├── src/styles.css
    ├── .env
    ├── package.json
    └── vite.config.js
```

## MongoDB setup

### Option A: Local MongoDB

1. Install MongoDB Community Server.
2. Start the MongoDB service.
3. In `backend/.env`, use:

```env
MONGO_URI=mongodb://127.0.0.1:27017/weather_forecast
```

4. MongoDB Compass can connect with:

```text
mongodb://127.0.0.1:27017
```

### Option B: MongoDB Atlas

1. Create a free Atlas cluster.
2. Create a database user.
3. Allow your IP address under Network Access.
4. Copy the connection string.
5. Replace the database name and credentials in `backend/.env`:

```env
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster.mongodb.net/weather_forecast
```

Never place `MONGO_URI` or passwords in React source code.

## Backend setup

```powershell
cd "C:\Users\Shri Gouri Patil\Desktop\weatherforecast\backend"
npm install
npm run dev
```

Backend (loopback only): `http://localhost:5000`

## Frontend setup

Open a second terminal:

```powershell
cd "C:\Users\Shri Gouri Patil\Desktop\weatherforecast\frontend"
npm install
npm run dev
```

Frontend (loopback only): `http://localhost:3000`

## Environment variables

`backend/.env` (copy from `.env.example` if this file does not already exist):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/weather_forecast
JWT_SECRET=use_a_private_random_value_at_least_32_bytes_long
WEATHER_API_KEY=
WEATHER_API_URL=https://api.openweathermap.org/data/2.5
FRONTEND_URL=http://localhost:3000
```

For real weather data, add a free OpenWeather API key to `WEATHER_API_KEY`. If it is empty, demo weather is returned.

`frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

## API endpoints

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Backend status |
| POST | `/api/auth/register` | No | Register user |
| POST | `/api/auth/login` | No | Verify credentials and set an HttpOnly session cookie |
| POST | `/api/auth/logout` | No | Clear the session cookie |
| GET | `/api/auth/profile` | Session cookie | Get profile |
| GET | `/api/weather/search?city=Pune` | Session cookie | Search weather |
| GET | `/api/weather/history` | Session cookie | Search history |
| POST | `/api/weather/saved-cities` | Session cookie | Save city |
| GET | `/api/weather/saved-cities` | Session cookie | View saved cities |
| DELETE | `/api/weather/saved-cities/:id` | Session cookie | Delete saved city |

## MongoDB collections

- `users` — full names, normalized emails and bcrypt password hashes
- `weatherhistories` — previously searched cities
- `savedcities` — cities saved by each authenticated user

## Authentication checks

Use a unique test email. The login request below preserves the session cookie for
the profile and logout requests.

Health:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Registration (passwords must match and be at least 8 characters):

```powershell
$testEmail = "weather-test-$([guid]::NewGuid().ToString('N'))@example.com"
$registerBody = @{ fullName = "Weather Test"; email = $testEmail; password = "WeatherTest123!"; confirmPassword = "WeatherTest123!" } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:5000/api/auth/register -Method POST -ContentType application/json -Body $registerBody
```

Login and profile:

```powershell
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$loginBody = @{ email = $testEmail; password = "WeatherTest123!" } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:5000/api/auth/login -Method POST -ContentType application/json -Body $loginBody -WebSession $session
Invoke-RestMethod -Uri http://localhost:5000/api/auth/profile -WebSession $session
Invoke-RestMethod -Uri http://localhost:5000/api/auth/logout -Method POST -WebSession $session
```

Expected checks: repeating registration returns HTTP 409; a wrong password or
unknown email returns HTTP 401; requesting the profile without a valid session
returns HTTP 401. Registration success does not log the user in automatically.
The dashboard checks the session with `/api/auth/profile` before rendering.

## Beginner explanation

- React provides the registration, login and dashboard pages.
- Express receives HTTP requests and handles business logic.
- Mongoose converts JavaScript objects to MongoDB documents.
- bcrypt encrypts passwords before they are stored.
- A short-lived JWT is kept in an HttpOnly, SameSite cookie and verified by the API.
- Axios sends API requests from React.
- Vite runs the React development server on port 3000.
