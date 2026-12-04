package com.example.weatherforecast.repository;

import com.example.weatherforecast.model.SearchHistory;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface SearchHistoryRepository extends MongoRepository<SearchHistory, String> {
}
