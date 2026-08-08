package com.travelplanner.controller;

import com.travelplanner.dto.TripRequest;
import com.travelplanner.dto.TripResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/trips")
@CrossOrigin(origins = "http://localhost:5173")
public class TripController {

    @PostMapping("/generate")
    public ResponseEntity<TripResponse> generateTrip(@Valid @RequestBody TripRequest request) {
        TripResponse response = new TripResponse();
        response.setItinerary("Placeholder Itinerary");
        response.setBudgetBreakdown(Map.of("Placeholder", 100.0));
        response.setPackingList(List.of("Placeholder Item"));
        response.setTravelTips(List.of("Placeholder Tip"));
        return ResponseEntity.ok(response);
    }

    @PostMapping("/save")
    public ResponseEntity<String> saveTrip(@Valid @RequestBody TripRequest request) {
        return ResponseEntity.ok("Trip saved successfully");
    }

    @GetMapping
    public ResponseEntity<List<TripResponse>> getTrips() {
        return ResponseEntity.ok(Collections.emptyList());
    }
}
