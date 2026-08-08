package com.travelplanner.dto;

import lombok.*;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripResponse {
    private Long id;
    private String startLocation;
    private String destination;
    private String travelDates;
    private String selectedTransportMode;
    private List<TransportationOptionDto> transportationOptions;
    private Integer passengers;
    private Integer days;
    private Double budget;
    private String travelStyle;
    private List<String> interests;
    private String itinerarySummary;
    private List<DailyPlanDto> dailyPlans;
    private Map<String, Double> budgetBreakdown;
    private List<String> packingList;
    private List<String> travelTips;
    private String weatherAdvice;
    private String createdAt;
}
