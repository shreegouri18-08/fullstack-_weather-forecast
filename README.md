# Weather Forecast Application

A beginner-friendly MCA mini project built with Java 17, Spring Boot 3, MongoDB, HTML, CSS and JavaScript.

## Features

- Search weather by city name
- Display temperature, feels-like temperature, humidity and wind speed
- Show a five-day forecast
- Save recent searches in MongoDB
- View and clear search history
- Demo mode that works without an API key
- Login page with demo username and password
- City-name suggestions and search history

## Folder Structure

```text
weatherforecast/
├── pom.xml
├── README.md
└── src/main
    ├── java/com/example/weatherforecast
    │   ├── WeatherForecastApplication.java
    │   ├── controller/WeatherController.java
    │   ├── service/WeatherService.java
    │   ├── repository/SearchHistoryRepository.java
    │   └── model/
    └── resources
        ├── application.properties
        └── static/
            ├── index.html
            ├── css/style.css
            └── js/app.js
```

## Prerequisites

- JDK 17 or newer
- Maven 3.8 or newer
- MongoDB Community Server
- Internet access for live weather data
- Optional: free OpenWeather API key

## MongoDB Setup

1. Install MongoDB Community Server.
2. Start MongoDB. The default local URI is:

```text
mongodb://localhost:27017/weather_forecast_db
```

3. No manual collection creation is required. MongoDB creates `search_history` automatically.

MongoDB Compass connection: `mongodb://localhost:27017`

## API Key Setup

The project starts in demo mode if the key is empty.

1. Register at OpenWeather and create an API key.
2. Open `src/main/resources/application.properties`.
3. Set:

```properties
weather.api.key=YOUR_ACTUAL_API_KEY
```

4. Restart Spring Boot.

## Run the Project

```powershell
cd "c:\Users\Shri Gouri Patil\Desktop\weatherforecast"
mvn spring-boot:run
```

Open: http://localhost:8080

Spring Boot is configured to listen only on `127.0.0.1`, so this application is not
available to other devices on the network.

## REST APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/status` | Check server and demo/live mode |
| GET | `/api/weather?city=Pune` | Get current weather and forecast |
| GET | `/api/history` | Get recent searches |
| DELETE | `/api/history` | Clear search history |
| POST | `/api/login` | Authenticate user |

Example history API: http://localhost:8080/api/history

## Demo Credentials

- **Username**: admin
- **Password**: admin123

## City Name Suggestions

- The application provides city name suggestions based on partial input.
- This feature helps users quickly find and select their city.

## Viva Questions

### 1. What is Spring Boot?
Spring Boot is a Java framework that simplifies Spring application setup with embedded servers and automatic configuration.

### 2. Why did you use MongoDB?
MongoDB stores data as flexible JSON-like documents. Search history is unstructured and easy to retrieve and update.

### 3. What is REST?
REST is an architectural style for communication. This project uses HTTP methods and JSON responses.

### 4. What is Controller, Service and Repository?
- Controller handles HTTP requests.
- Service contains business logic.
- Repository performs database operations.

### 5. What is Maven?
Maven manages dependencies and builds the Java project.

### 6. What happens in demo mode?
When `weather.api.key` is empty, the backend generates sample weather data. This allows the complete project to run without a third-party API key.

### 7. What happens in live mode?
The backend calls OpenWeather's current and forecast APIs and converts JSON responses to Java objects.

### 8. Which MongoDB collection is used?
The `search_history` collection. Spring Data MongoDB maps the `SearchHistory` model to this collection.

### 9. What is responsive design?
The CSS media queries adapt the layout for desktops, tablets and mobile screens.

### 10. What is CORS in this project?
CORS is not required because frontend files are served by Spring Boot on the same origin as the API.

### 11. How does the login feature work?
- The login feature authenticates users using a username and password.
- Demo credentials are provided for testing.
- City-name suggestions are available based on the search history.
