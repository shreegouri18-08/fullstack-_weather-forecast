package com.example.weatherforecast.service;

import com.example.weatherforecast.model.ForecastDay;
import com.example.weatherforecast.model.SearchHistory;
import com.example.weatherforecast.model.WeatherResponse;
import com.example.weatherforecast.repository.SearchHistoryRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

@Service
public class WeatherService {
    private final SearchHistoryRepository repository;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${weather.api.key:}")
    private String apiKey;

    @Value("${weather.api.base-url:https://api.openweathermap.org/data/2.5}")
    private String apiBaseUrl;

    public WeatherService(SearchHistoryRepository repository) {
        this.repository = repository;
    }

    public boolean isDemoMode() {
        return apiKey == null || apiKey.trim().isEmpty() || apiKey.equals("YOUR_API_KEY");
    }

    public WeatherResponse getWeather(String city) throws Exception {
        if (city == null || city.trim().isEmpty()) {
            throw new IllegalArgumentException("City name is required");
        }
        city = city.trim();

        WeatherResponse response = isDemoMode()
                ? createDemoWeather(city)
                : fetchLiveWeather(city);

        saveHistory(response);
        return response;
    }

    private WeatherResponse fetchLiveWeather(String city) throws Exception {
        String currentUrl = apiBaseUrl + "/weather?q=" + city
                + "&appid=" + apiKey + "&units=metric";
        JsonNode current = objectMapper.readTree(restTemplate.getForObject(currentUrl, String.class));

        if (current.has("cod") && "404".equals(current.path("cod").asText())) {
            throw new IllegalArgumentException("City not found: " + city);
        }

        String forecastUrl = apiBaseUrl + "/forecast?q=" + city
                + "&appid=" + apiKey + "&units=metric";
        JsonNode forecastRoot = objectMapper.readTree(restTemplate.getForObject(forecastUrl, String.class));

        WeatherResponse result = new WeatherResponse();
        result.setCity(current.path("name").asText(city));
        result.setCountry(current.path("sys").path("country").asText(""));
        result.setTemperature(round(current.path("main").path("temp").asDouble()) + " C");
        result.setFeelsLike(round(current.path("main").path("feels_like").asDouble()) + " C");
        result.setHumidity(current.path("main").path("humidity").asText("0") + "%");
        result.setWindSpeed(round(current.path("wind").path("speed").asDouble() * 3.6) + " km/h");
        result.setCondition(current.path("weather").path(0).path("main").asText("Clear"));
        result.setDescription(current.path("weather").path(0).path("description").asText("").toUpperCase(Locale.ROOT));
        result.setIcon(current.path("weather").path(0).path("icon").asText("01d"));
        result.setForecast(createLiveForecast(forecastRoot));
        return result;
    }

    private List<ForecastDay> createLiveForecast(JsonNode root) {
        List<ForecastDay> result = new ArrayList<>();
        List<String> usedDates = new ArrayList<>();
        JsonNode list = root.path("list");
        for (JsonNode item : list) {
            String dateTime = item.path("dt_txt").asText("");
            if (dateTime.length() < 10) continue;
            String date = dateTime.substring(0, 10);
            if (usedDates.contains(date) || date.equals(LocalDate.now().toString())) continue;
            usedDates.add(date);
            ForecastDay day = new ForecastDay();
            day.setDate(date);
            day.setTemperature(round(item.path("main").path("temp").asDouble()) + " C");
            day.setMinimum(round(item.path("main").path("temp_min").asDouble()) + " C");
            day.setMaximum(round(item.path("main").path("temp_max").asDouble()) + " C");
            day.setCondition(item.path("weather").path(0).path("main").asText("Clear"));
            day.setIcon(item.path("weather").path(0).path("icon").asText("01d"));
            result.add(day);
            if (result.size() == 5) break;
        }
        return result;
    }

    private WeatherResponse createDemoWeather(String city) {
        int seed = Math.abs(city.toLowerCase(Locale.ROOT).hashCode());
        double temp = 18 + (seed % 15);
        WeatherResponse result = new WeatherResponse();
        result.setCity(city.substring(0, 1).toUpperCase(Locale.ROOT) + city.substring(1));
        result.setCountry("Demo");
        result.setTemperature(round(temp) + " C");
        result.setFeelsLike(round(temp - 1) + " C");
        result.setHumidity((45 + seed % 40) + "%");
        result.setWindSpeed((8 + seed % 18) + " km/h");
        result.setCondition(seed % 2 == 0 ? "Clear" : "Clouds");
        result.setDescription(seed % 2 == 0 ? "Clear Sky" : "Partly Cloudy");
        result.setIcon(seed % 2 == 0 ? "01d" : "02d");

        List<ForecastDay> forecast = new ArrayList<>();
        String[] conditions = {"Clear", "Clouds", "Rain", "Clear", "Clouds"};
        String[] icons = {"01d", "02d", "10d", "01d", "03d"};
        for (int i = 1; i <= 5; i++) {
            ForecastDay day = new ForecastDay();
            day.setDate(LocalDate.now().plusDays(i).format(DateTimeFormatter.ISO_DATE));
            day.setTemperature(round(temp + (i % 3) - 1) + " C");
            day.setMinimum(round(temp - 3 + i % 2) + " C");
            day.setMaximum(round(temp + 3 + i % 2) + " C");
            day.setCondition(conditions[i - 1]);
            day.setIcon(icons[i - 1]);
            forecast.add(day);
        }
        result.setForecast(forecast);
        return result;
    }

    private String round(double value) {
        return String.valueOf(Math.round(value));
    }

    private void saveHistory(WeatherResponse response) {
        try {
            SearchHistory history = new SearchHistory();
            history.setCity(response.getCity());
            history.setCountry(response.getCountry());
            history.setTemperature(response.getTemperature());
            history.setCondition(response.getCondition());
            history.setSearchedAt(LocalDateTime.now());
            repository.save(history);
        } catch (Exception exception) {
            // The app remains usable in demo mode even if MongoDB is offline.
        }
    }

    public List<SearchHistory> getHistory() {
        try {
            return repository.findAll(Sort.by(Sort.Direction.DESC, "searchedAt"));
        } catch (Exception exception) {
            return new ArrayList<>();
        }
    }

    public void clearHistory() {
        try {
            repository.deleteAll();
        } catch (Exception exception) {
            // Ignore database availability errors for a graceful demo experience.
        }
    }
}
