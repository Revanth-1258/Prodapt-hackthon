package com.travelplanner.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DailyPlanDto {
    private int dayNumber;
    private String title;
    private String morningActivity;
    private String afternoonActivity;
    private String eveningActivity;
    private double estimatedCost;
    private String accommodation;
    private String culinaryHighlights;
    private String mustVisitPlaces;
    private String dailyInsiderTip;
}
