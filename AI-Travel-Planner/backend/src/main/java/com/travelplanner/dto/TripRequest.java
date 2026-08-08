package com.travelplanner.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TripRequest {

    private String startLocation;

    @NotBlank(message = "Destination is required")
    private String destination;

    private String travelDates;

    private String transportationMode; // Flight, Train, Bus, Car

    private Integer days;

    private Integer passengers; // Number of members/travelers

    @NotNull(message = "Budget is required")
    @Min(value = 50, message = "Minimum budget is $50")
    private Double budget;

    @NotBlank(message = "Travel style is required")
    private String travelStyle;

    private List<String> interests;

    private String apiKey;
}
