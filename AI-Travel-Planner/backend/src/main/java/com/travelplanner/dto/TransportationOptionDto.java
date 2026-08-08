package com.travelplanner.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransportationOptionDto {
    private String mode; // Flight, Train, Bus, Car
    private String icon;
    private double costPerPerson;
    private double roundTripCost; // total for all passengers
    private int passengers;
    private String estimatedDuration;
    private String description;
    private boolean available; // Is feasible for route
    private boolean selected;
}
