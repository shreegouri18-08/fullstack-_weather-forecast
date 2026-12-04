package com.example.weatherforecast.controller;

import com.example.weatherforecast.model.SearchHistory;
import com.example.weatherforecast.model.WeatherResponse;
import com.example.weatherforecast.service.WeatherService;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class WeatherController {
    private final WeatherService weatherService;

    public WeatherController(WeatherService weatherService) {
        this.weatherService = weatherService;
    }

    @GetMapping("/weather")
    public ResponseEntity<?> getWeather(@RequestParam String city) {
        try {
            WeatherResponse weather = weatherService.getWeather(city);
            return ResponseEntity.ok(weather);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(Map.of("error", exception.getMessage()));
        } catch (Exception exception) {
            return ResponseEntity.status(503).body(Map.of("error", "Weather service is unavailable. Try demo mode or check your API key."));
        }
    }

    @GetMapping("/history")
    public List<SearchHistory> getHistory() {
        return weatherService.getHistory();
    }

    @DeleteMapping("/history")
    public ResponseEntity<Map<String, String>> clearHistory() {
        weatherService.clearHistory();
        return ResponseEntity.ok(Map.of("message", "Search history cleared"));
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of("status", "running", "demoMode", weatherService.isDemoMode());
    }
}
