package com.travelplanner.dto;

import lombok.Data;

import java.util.List;
import java.util.Map;

public class TripResponse {
    private String itinerary;
    private Map<String, Double> budgetBreakdown;
    private List<String> packingList;
    private List<String> travelTips;

    public String getItinerary() { return itinerary; }
    public void setItinerary(String itinerary) { this.itinerary = itinerary; }
    public Map<String, Double> getBudgetBreakdown() { return budgetBreakdown; }
    public void setBudgetBreakdown(Map<String, Double> budgetBreakdown) { this.budgetBreakdown = budgetBreakdown; }
    public List<String> getPackingList() { return packingList; }
    public void setPackingList(List<String> packingList) { this.packingList = packingList; }
    public List<String> getTravelTips() { return travelTips; }
    public void setTravelTips(List<String> travelTips) { this.travelTips = travelTips; }
}
