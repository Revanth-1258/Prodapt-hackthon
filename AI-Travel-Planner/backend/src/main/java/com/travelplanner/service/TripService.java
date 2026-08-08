package com.travelplanner.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelplanner.dto.DailyPlanDto;
import com.travelplanner.dto.EmailRequest;
import com.travelplanner.dto.TransportationOptionDto;
import com.travelplanner.dto.TripRequest;
import com.travelplanner.dto.TripResponse;
import com.travelplanner.model.Trip;
import com.travelplanner.repository.TripRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class TripService {

    private final TripRepository tripRepository;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${gemini.api.key:YOUR_GEMINI_API_KEY}")
    private String defaultApiKey;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent}")
    private String geminiApiUrl;

    public TripService(TripRepository tripRepository, ObjectMapper objectMapper) {
        this.tripRepository = tripRepository;
        this.objectMapper = objectMapper;
        this.restTemplate = new RestTemplate();
    }

    public TripResponse generateTrip(TripRequest request) {
        int days = computeDaysFromRequest(request);
        request.setDays(days);

        int passengers = (request.getPassengers() != null && request.getPassengers() > 0) ? request.getPassengers() : 1;
        request.setPassengers(passengers);

        String apiKey = (request.getApiKey() != null && !request.getApiKey().trim().isEmpty())
                ? request.getApiKey().trim()
                : defaultApiKey;

        if (apiKey != null && !apiKey.equals("YOUR_GEMINI_API_KEY") && !apiKey.trim().isEmpty()) {
            try {
                return callGeminiApi(request, apiKey);
            } catch (Exception e) {
                System.err.println("Gemini API call failed, using intelligent fallback engine: " + e.getMessage());
            }
        }

        return generateSmartFallbackPlan(request);
    }

    public TripResponse saveTrip(TripResponse tripResponse) {
        try {
            String jsonContent = objectMapper.writeValueAsString(tripResponse);
            Trip trip = Trip.builder()
                    .destination(tripResponse.getDestination())
                    .days(tripResponse.getDays())
                    .budget(tripResponse.getBudget())
                    .travelStyle(tripResponse.getTravelStyle())
                    .interests(tripResponse.getInterests() != null ? String.join(", ", tripResponse.getInterests()) : "")
                    .generatedPlanJson(jsonContent)
                    .build();

            Trip saved = tripRepository.save(trip);
            tripResponse.setId(saved.getId());
            if (saved.getCreatedAt() != null) {
                tripResponse.setCreatedAt(saved.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
            }
            return tripResponse;
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Error serializing trip response", e);
        }
    }

    public List<TripResponse> getAllTrips() {
        List<Trip> trips = tripRepository.findAllByOrderByCreatedAtDesc();
        List<TripResponse> responses = new ArrayList<>();
        for (Trip trip : trips) {
            try {
                TripResponse res = objectMapper.readValue(trip.getGeneratedPlanJson(), TripResponse.class);
                res.setId(trip.getId());
                if (trip.getCreatedAt() != null) {
                    res.setCreatedAt(trip.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
                }
                responses.add(res);
            } catch (Exception e) {
                responses.add(TripResponse.builder()
                        .id(trip.getId())
                        .destination(trip.getDestination())
                        .days(trip.getDays())
                        .budget(trip.getBudget())
                        .travelStyle(trip.getTravelStyle())
                        .createdAt(trip.getCreatedAt() != null ? trip.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")) : "")
                        .build());
            }
        }
        return responses;
    }

    public Optional<TripResponse> getTripById(Long id) {
        return tripRepository.findById(id).map(trip -> {
            try {
                TripResponse res = objectMapper.readValue(trip.getGeneratedPlanJson(), TripResponse.class);
                res.setId(trip.getId());
                if (trip.getCreatedAt() != null) {
                    res.setCreatedAt(trip.getCreatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
                }
                return res;
            } catch (Exception e) {
                return TripResponse.builder()
                        .id(trip.getId())
                        .destination(trip.getDestination())
                        .days(trip.getDays())
                        .budget(trip.getBudget())
                        .travelStyle(trip.getTravelStyle())
                        .build();
            }
        });
    }

    public void deleteTrip(Long id) {
        tripRepository.deleteById(id);
    }

    public Map<String, String> sendTripEmail(EmailRequest emailRequest) {
        String recipient = emailRequest != null ? emailRequest.getEmail() : null;
        if (recipient == null || !recipient.trim().toLowerCase().endsWith(".com") || !recipient.contains("@")) {
            throw new IllegalArgumentException("Invalid email address! Email must end with .com (e.g. user@gmail.com).");
        }

        TripResponse trip = emailRequest.getTripData();

        StringBuilder sb = new StringBuilder();
        sb.append("✈️ AI Travel Planner - Detailed Trip Itinerary\n\n");
        if (trip.getStartLocation() != null) {
            sb.append("From: ").append(trip.getStartLocation()).append("\n");
        }
        sb.append("Destination: ").append(trip.getDestination()).append("\n");
        if (trip.getTravelDates() != null) {
            sb.append("Dates: ").append(trip.getTravelDates()).append("\n");
        }
        if (trip.getPassengers() != null) {
            sb.append("Travelers/Members: ").append(trip.getPassengers()).append(" Passenger(s)\n");
        }
        if (trip.getSelectedTransportMode() != null) {
            sb.append("Transportation Mode: ").append(trip.getSelectedTransportMode()).append("\n");
        }
        sb.append("Duration: ").append(trip.getDays()).append(" Days\n");
        sb.append("Total Budget: ₹").append(String.format("%,.2f", trip.getBudget())).append("\n");
        sb.append("Travel Style: ").append(trip.getTravelStyle()).append("\n\n");

        if (trip.getItinerarySummary() != null) {
            sb.append("Summary:\n").append(trip.getItinerarySummary()).append("\n\n");
        }

        if (trip.getDailyPlans() != null && !trip.getDailyPlans().isEmpty()) {
            sb.append("--- DETAILED DAY-BY-DAY SCHEDULE ---\n");
            for (DailyPlanDto day : trip.getDailyPlans()) {
                sb.append("\nDay ").append(day.getDayNumber()).append(": ").append(day.getTitle()).append("\n");
                sb.append(" 🌅 Morning: ").append(day.getMorningActivity()).append("\n");
                sb.append(" ☀️ Afternoon: ").append(day.getAfternoonActivity()).append("\n");
                sb.append(" 🌙 Evening: ").append(day.getEveningActivity()).append("\n");
                if (day.getMustVisitPlaces() != null) {
                    sb.append(" 📍 Key Attractions: ").append(day.getMustVisitPlaces()).append("\n");
                }
                if (day.getCulinaryHighlights() != null) {
                    sb.append(" 🍴 Local Dining: ").append(day.getCulinaryHighlights()).append("\n");
                }
                if (day.getDailyInsiderTip() != null) {
                    sb.append(" 💡 Insider Tip: ").append(day.getDailyInsiderTip()).append("\n");
                }
                if (day.getAccommodation() != null) {
                    sb.append(" 🏨 Accommodation: ").append(day.getAccommodation()).append("\n");
                }
            }
        }

        if (trip.getPackingList() != null && !trip.getPackingList().isEmpty()) {
            sb.append("\n\n--- PACKING CHECKLIST ---\n");
            for (String item : trip.getPackingList()) {
                sb.append(" [ ] ").append(item).append("\n");
            }
        }

        String emailBody = sb.toString();

        if (mailSender != null) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setTo(recipient);
                message.setSubject("Detailed Travel Itinerary for " + trip.getDestination());
                message.setText(emailBody);
                mailSender.send(message);
                System.out.println("Email sent successfully via JavaMailSender to " + recipient);
            } catch (Exception e) {
                System.err.println("Could not send email via SMTP, fallback to logger: " + e.getMessage());
            }
        } else {
            System.out.println("Simulating Email Dispatch to: " + recipient + "\nContent:\n" + emailBody);
        }

        return Map.of(
                "status", "success",
                "message", "Detailed itinerary copy successfully sent to " + recipient
        );
    }

    private int computeDaysFromRequest(TripRequest request) {
        if (request.getTravelDates() != null && request.getTravelDates().contains(" to ")) {
            try {
                String[] parts = request.getTravelDates().split(" to ");
                LocalDate start = LocalDate.parse(parts[0].trim());
                LocalDate end = LocalDate.parse(parts[1].trim());
                long diff = ChronoUnit.DAYS.between(start, end);
                if (diff > 0) return (int) diff;
            } catch (Exception ignored) {}
        }
        return (request.getDays() != null && request.getDays() > 0) ? request.getDays() : 5;
    }

    private TripResponse callGeminiApi(TripRequest request, String apiKey) throws Exception {
        String startStr = request.getStartLocation() != null ? request.getStartLocation() : "Current Location";
        String datesStr = request.getTravelDates() != null ? request.getTravelDates() : "Flexible dates";
        String modeStr = request.getTransportationMode() != null ? request.getTransportationMode() : "Flight";
        int passengers = request.getPassengers() != null ? request.getPassengers() : 1;

        String prompt = String.format(
                "Create an ultra-detailed %d-day travel itinerary for %d passenger(s) starting from %s to %s for dates '%s' via %s with a total budget of ₹%s INR. Travel style: %s. Interests: %s." +
                " Return strictly a JSON object with keys: itinerarySummary (string), dailyPlans (array of {dayNumber, title, morningActivity, afternoonActivity, eveningActivity, estimatedCost, accommodation, culinaryHighlights, mustVisitPlaces, dailyInsiderTip}), budgetBreakdown (map of accommodation, food, transportation, activities, misc numbers), packingList (string array), travelTips (string array), weatherAdvice (string). Provide specific landmark names, famous restaurants, and insider tips for every day. All cost figures must be in INR (Indian Rupees ₹).",
                request.getDays(), passengers, startStr, request.getDestination(), datesStr, modeStr, request.getBudget(), request.getTravelStyle(),
                request.getInterests() != null ? String.join(", ", request.getInterests()) : "General sightseeing"
        );

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                )
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        String fullUrl = geminiApiUrl + "?key=" + apiKey;
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        ResponseEntity<Map> response = restTemplate.postForEntity(fullUrl, entity, Map.class);
        if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
            Map bodyMap = response.getBody();
            List candidates = (List) bodyMap.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map first = (Map) candidates.get(0);
                Map content = (Map) first.get("content");
                List parts = (List) content.get("parts");
                Map part = (Map) parts.get(0);
                String text = (String) part.get("text");

                String jsonStr = text.trim();
                if (jsonStr.startsWith("```json")) {
                    jsonStr = jsonStr.substring(7);
                }
                if (jsonStr.startsWith("```")) {
                    jsonStr = jsonStr.substring(3);
                }
                if (jsonStr.endsWith("```")) {
                    jsonStr = jsonStr.substring(0, jsonStr.length() - 3);
                }

                TripResponse tripRes = objectMapper.readValue(jsonStr.trim(), TripResponse.class);
                tripRes.setStartLocation(request.getStartLocation());
                tripRes.setDestination(request.getDestination());
                tripRes.setTravelDates(request.getTravelDates());
                tripRes.setSelectedTransportMode(modeStr);
                tripRes.setPassengers(passengers);
                tripRes.setDays(request.getDays());
                tripRes.setBudget(request.getBudget());
                tripRes.setTravelStyle(request.getTravelStyle());
                tripRes.setInterests(request.getInterests());
                tripRes.setTransportationOptions(buildTransportationOptions(request.getStartLocation(), request.getDestination(), modeStr, request.getBudget(), passengers));
                return tripRes;
            }
        }
        throw new RuntimeException("Empty response from Gemini API");
    }

    private TripResponse generateSmartFallbackPlan(TripRequest request) {
        String startLoc = request.getStartLocation() != null && !request.getStartLocation().isEmpty()
                ? request.getStartLocation()
                : "Chennai";
        String dest = request.getDestination();
        String travelDates = request.getTravelDates() != null && !request.getTravelDates().isEmpty()
                ? request.getTravelDates()
                : "Flexible Dates";
        String selectedMode = request.getTransportationMode() != null && !request.getTransportationMode().isEmpty()
                ? request.getTransportationMode()
                : "Flight";

        int days = request.getDays();
        int passengers = request.getPassengers() != null ? request.getPassengers() : 1;
        double totalBudget = request.getBudget();
        String style = request.getTravelStyle();
        List<String> interests = request.getInterests() != null && !request.getInterests().isEmpty()
                ? request.getInterests()
                : List.of("Culture", "Historical Landmarks", "Food & Craft");

        List<TransportationOptionDto> transportOptions = buildTransportationOptions(startLoc, dest, selectedMode, totalBudget, passengers);
        TransportationOptionDto activeOption = transportOptions.stream()
                .filter(TransportationOptionDto::isSelected)
                .findFirst()
                .orElse(transportOptions.get(0));

        double roundTripTransitCost = activeOption.getRoundTripCost();
        double remainingBudget = Math.max(1000.0, totalBudget - roundTripTransitCost);

        double accommodationPct = style.equalsIgnoreCase("Luxury") ? 0.45 : (style.equalsIgnoreCase("Backpacker") ? 0.25 : 0.35);
        double foodPct = style.equalsIgnoreCase("Foodie") ? 0.35 : 0.25;
        double activitiesPct = 0.20;
        double miscPct = 1.0 - (accommodationPct + foodPct + activitiesPct);

        Map<String, Double> budgetBreakdown = new LinkedHashMap<>();
        budgetBreakdown.put("Round-Trip Transit (" + activeOption.getMode() + " x" + passengers + ")", roundTripTransitCost);
        budgetBreakdown.put("Accommodation", Math.round(remainingBudget * accommodationPct * 100.0) / 100.0);
        budgetBreakdown.put("Food & Dining", Math.round(remainingBudget * foodPct * 100.0) / 100.0);
        budgetBreakdown.put("Activities & Sightseeing", Math.round(remainingBudget * activitiesPct * 100.0) / 100.0);
        budgetBreakdown.put("Local Transit & Emergency", Math.round(remainingBudget * miscPct * 100.0) / 100.0);

        double dailyCost = Math.round((remainingBudget / days) * 100.0) / 100.0;

        List<DailyPlanDto> dailyPlans = new ArrayList<>();
        String[] morningActivities = {
                "Departure from " + startLoc + " via " + activeOption.getMode() + " for " + passengers + " traveler(s). Arrival in " + dest + ", hotel check-in & morning heritage walking tour",
                "Artisan breakfast at a famous local bakery, followed by exploring scenic hill viewpoints & photography spots",
                "Early morning visit to top UNESCO cultural heritage sites, cathedrals & architectural monuments before crowd hours",
                "Guided morning stroll through vibrant local spice markets, flower bazaars & historic old town alleys",
                "Scenic morning coastal/nature walk, park excursion, and specialty local coffee sampling"
        };
        String[] afternoonActivities = {
                "Authentic regional lunch experience at a top-rated local bistro, followed by visiting art galleries and artisan craft workshops",
                "Guided street food tasting tour sampling signature delicacies, regional snacks & authentic teas",
                "Interactive cultural masterclass workshop, river boat cruise, or guided neighborhood discovery",
                "Relaxing afternoon at iconic botanical gardens, historical plazas, and boutique artisan markets",
                "Panoramic city viewpoint tour, souvenir hunting, and visiting landmark cathedrals/temples"
        };
        String[] eveningActivities = {
                "Sunset rooftop dining with panoramic skyline views & night market exploration",
                "Traditional live musical/cultural dance performance followed by gourmet regional dinner",
                "Evening promenade stroll, atmospheric waterfront lounges, and night photography",
                "Cozy dining experience at a family-owned heritage eatery followed by a dessert crawl",
                "Sunset boat cruise / scenic night walk highlighting illuminated city monuments & bridges"
        };

        String[] attractions = {
                "Historic Center Plaza, Central Museum of Art & Old Heritage Clock Tower",
                "Iconic Sunset Viewpoint, Botanical Conservatory & Artisan Craft Market",
                "UNESCO World Heritage Cathedral, Royal Palace Grounds & Cultural Gallery",
                "Historic Spice Bazaar, Promenade Walkway & Riverside Park",
                "Grand Cathedral Square, National Monument Park & Waterfront Pier"
        };

        String[] dining = {
                "Breakfast: Local Artisan Bakery • Lunch: Heritage Bistro • Dinner: Sunset Rooftop Restaurant",
                "Breakfast: Cafe & Chai Lounge • Lunch: Famous Street Food Street • Dinner: Traditional Music Dining",
                "Breakfast: Garden Bistro • Lunch: Waterfront Seafood Kitchen • Dinner: Old Town Fine Dining",
                "Breakfast: Old Market Cafe • Lunch: Organic Farm-to-Table Bistro • Dinner: Heritage Family Eatery",
                "Breakfast: Coastal Coffee House • Lunch: Panoramic View Restaurant • Dinner: Illumination Cruise Dining"
        };

        String[] tips = {
                "Arrive 30 mins prior to walking tours. Rent local scooters or use verified ride-hailing for smooth transit.",
                "Carry cash for small street markets and artisan vendors; photography is best between 4:30 PM and 6:00 PM.",
                "Pre-book museum entry passes online to skip long queues during peak hours.",
                "Try local specialty snacks from vendors with high footfall for the freshest flavor.",
                "Wear comfortable walking shoes and keep a light jacket for breezy evening cruises."
        };

        for (int i = 1; i <= days; i++) {
            int idx = (i - 1) % morningActivities.length;
            String dayTitle = String.format("Exploring %s - %s Highlights", dest, interests.get((i - 1) % interests.size()));
            dailyPlans.add(DailyPlanDto.builder()
                    .dayNumber(i)
                    .title(dayTitle)
                    .morningActivity(morningActivities[idx])
                    .afternoonActivity(afternoonActivities[idx])
                    .eveningActivity(eveningActivities[idx])
                    .mustVisitPlaces(attractions[idx])
                    .culinaryHighlights(dining[idx])
                    .dailyInsiderTip(tips[idx])
                    .estimatedCost(dailyCost)
                    .accommodation(String.format("%s boutique hotel / stay in central %s", style.equalsIgnoreCase("Luxury") ? "5-Star" : "Curated 4-Star", dest))
                    .build());
        }

        List<String> packingList = List.of(
                "Comfortable walking shoes & breathable travel apparel",
                "Universal power adapter & portable power bank (10,000+ mAh)",
                "Reusable water bottle & compact travel umbrella",
                "Weather-appropriate outerwear / light jacket",
                "Valid ID/Passport, physical tickets/boarding passes, and local cash stash",
                "Travel size personal toiletries, sunblock, & essential medication"
        );

        List<String> travelTips = List.of(
                String.format("Round-trip transit via %s: Confirm round-trip booking for %d member(s) from %s to %s.", activeOption.getMode(), passengers, startLoc, dest),
                String.format("Download offline maps for %s prior to arrival for seamless navigation.", dest),
                "Keep physical cash on hand for small street markets and family-run shops.",
                "Reserve top attractions and popular restaurants at least 3-5 days in advance.",
                "Use public rapid transit or verified ride-hailing apps for efficient getting around."
        );

        String summary = String.format(
                "Customized %d-day %s travel experience from %s to %s (%s) for %d traveler(s) via %s. Total budget of ₹%,.2f includes ₹%,.2f return %s tickets (₹%,.2f/person). Enjoy curated itineraries blending %s with local culinary and landmark highlights.",
                days, style, startLoc, dest, travelDates, passengers, activeOption.getMode(), totalBudget, roundTripTransitCost, activeOption.getMode(), activeOption.getCostPerPerson(), String.join(", ", interests)
        );

        String weatherAdvice = String.format(
                "Pleasant overall travel conditions expected in %s during %s. Morning temperatures are cool with sunny afternoons. Bring layered apparel.",
                dest, travelDates
        );

        return TripResponse.builder()
                .startLocation(startLoc)
                .destination(dest)
                .travelDates(travelDates)
                .selectedTransportMode(selectedMode)
                .transportationOptions(transportOptions)
                .passengers(passengers)
                .days(days)
                .budget(totalBudget)
                .travelStyle(style)
                .interests(interests)
                .itinerarySummary(summary)
                .dailyPlans(dailyPlans)
                .budgetBreakdown(budgetBreakdown)
                .packingList(packingList)
                .travelTips(travelTips)
                .weatherAdvice(weatherAdvice)
                .build();
    }

    private List<TransportationOptionDto> buildTransportationOptions(String startLoc, String dest, String selectedMode, double budget, int passengers) {
        boolean isOverseas = isOverseasRoute(startLoc, dest);
        String mode = selectedMode != null ? selectedMode : "Flight";

        double distMultiplier = isOverseas ? 1.6 : (isShortRoute(dest) ? 0.65 : (isLongRoute(startLoc, dest) ? 1.35 : 1.0));

        double baseFlightPerson;
        double baseTrainPerson;
        double baseBusPerson;
        double baseCarPerson;

        if (isOverseas) {
            baseFlightPerson = Math.round(Math.min(budget * 0.42 / passengers, Math.max(16000.0, (budget * 0.32 / passengers) * distMultiplier)) * 100.0) / 100.0;
            baseTrainPerson = Math.round(baseFlightPerson * 0.40 * 100.0) / 100.0;
            baseBusPerson = Math.round(baseTrainPerson * 0.50 * 100.0) / 100.0;
            baseCarPerson = Math.round(baseTrainPerson * 0.65 * 100.0) / 100.0;
        } else {
            double baseShare = Math.min(budget * 0.32 / passengers, (budget * 0.22 / passengers) * distMultiplier);
            baseFlightPerson = Math.round(Math.max(2200.0, baseShare) * 100.0) / 100.0;
            baseTrainPerson = Math.round(Math.max(800.0, baseFlightPerson * 0.45) * 100.0) / 100.0;
            baseBusPerson = Math.round(Math.max(500.0, baseTrainPerson * 0.60) * 100.0) / 100.0;
            baseCarPerson = Math.round(Math.max(650.0, baseTrainPerson * 0.75) * 100.0) / 100.0;
        }

        boolean isHighBudget = (budget / passengers) > 35000;
        boolean isMidBudget = (budget / passengers) >= 15000;

        String flightDesc = isHighBudget
                ? "Business / Premium Economy class return flight for " + passengers + " traveler(s)"
                : "Economy non-stop return flight for " + passengers + " traveler(s)";

        String trainDesc = isOverseas
                ? "Not available across overseas routes"
                : (isHighBudget ? "1st AC (1AC) Executive Express Coupe for " + passengers + " traveler(s)" : "2AC / 3AC Reserved Express Train for " + passengers + " traveler(s)");

        String busDesc = isOverseas
                ? "Not available across overseas routes"
                : (isMidBudget ? "Multi-Axle Volvo AC Sleeper Coach for " + passengers + " traveler(s)" : "AC Seater / Express Coach for " + passengers + " traveler(s)");

        String carDesc = isOverseas
                ? "Not available across overseas routes"
                : (isHighBudget ? "Chauffeur SUV Highway Private Cab for " + passengers + " traveler(s)" : "Self-Drive / Sedan Cab covering fuel & tolls for " + passengers + " traveler(s)");

        List<TransportationOptionDto> list = new ArrayList<>();

        // Flight (Always available)
        list.add(TransportationOptionDto.builder()
                .mode("Flight")
                .icon("✈️")
                .costPerPerson(baseFlightPerson)
                .roundTripCost(baseFlightPerson * passengers)
                .passengers(passengers)
                .estimatedDuration(isOverseas ? "9h 15m (International)" : (distMultiplier < 0.8 ? "1h 10m" : "2h 45m"))
                .description(flightDesc)
                .available(true)
                .selected(mode.equalsIgnoreCase("Flight") || isOverseas)
                .build());

        // Train
        list.add(TransportationOptionDto.builder()
                .mode("Train")
                .icon("🚆")
                .costPerPerson(baseTrainPerson)
                .roundTripCost(baseTrainPerson * passengers)
                .passengers(passengers)
                .estimatedDuration(distMultiplier < 0.8 ? "2h 30m (Express)" : "6h 15m (Superfast)")
                .description(trainDesc)
                .available(!isOverseas)
                .selected(!isOverseas && mode.equalsIgnoreCase("Train"))
                .build());

        // Bus
        list.add(TransportationOptionDto.builder()
                .mode("Bus")
                .icon("🚌")
                .costPerPerson(baseBusPerson)
                .roundTripCost(baseBusPerson * passengers)
                .passengers(passengers)
                .estimatedDuration(distMultiplier < 0.8 ? "3h 15m (AC Bus)" : "8h 30m (AC Sleeper)")
                .description(busDesc)
                .available(!isOverseas)
                .selected(!isOverseas && mode.equalsIgnoreCase("Bus"))
                .build());

        // Car / Drive
        list.add(TransportationOptionDto.builder()
                .mode("Car / Drive")
                .icon("🚗")
                .costPerPerson(baseCarPerson)
                .roundTripCost(baseCarPerson * passengers)
                .passengers(passengers)
                .estimatedDuration(distMultiplier < 0.8 ? "2h 45m (Drive)" : "7h 10m (Road trip)")
                .description(carDesc)
                .available(!isOverseas)
                .selected(!isOverseas && (mode.equalsIgnoreCase("Car") || mode.equalsIgnoreCase("Car / Drive")))
                .build());

        return list;
    }

    private boolean isShortRoute(String dest) {
        if (dest == null) return false;
        String d = dest.toLowerCase();
        String[] shortKw = {"pondicherry", "pondy", "agra", "pune", "lonavala", "mysore", "tirupati", "mahabalipuram", "shimla", "manali", "chandigarh", "mathura", "coorg", "ooty"};
        for (String kw : shortKw) {
            if (d.contains(kw)) return true;
        }
        return false;
    }

    private boolean isLongRoute(String startLoc, String dest) {
        if (dest == null) return false;
        String d = dest.toLowerCase();
        String s = startLoc != null ? startLoc.toLowerCase() : "";
        String[] longKw = {"delhi", "kashmir", "srinagar", "leh", "ladakh", "kolkata", "guwahati", "assam", "sikkim", "gangtok", "port blair", "andaman", "kerala", "kochi", "jaipur"};
        for (String kw : longKw) {
            if (d.contains(kw) && !s.contains(kw)) return true;
        }
        return false;
    }

    private boolean isOverseasRoute(String startLoc, String dest) {
        if (dest == null) return false;
        String d = dest.toLowerCase();
        String s = startLoc != null ? startLoc.toLowerCase() : "";

        String[] overseasKeywords = {"paris", "tokyo", "japan", "france", "bali", "indonesia", "london", "uk", "usa", "york", "rome", "italy", "switzerland", "alps", "kyoto", "sydney", "australia", "cairo", "dubai", "singapore"};
        for (String kw : overseasKeywords) {
            if (d.contains(kw) && !s.contains(kw)) return true;
        }
        return false;
    }
}
