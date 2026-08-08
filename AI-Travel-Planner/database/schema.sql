CREATE DATABASE IF NOT EXISTS travel_planner;
USE travel_planner;

CREATE TABLE IF NOT EXISTS trips (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    destination VARCHAR(255) NOT NULL,
    days INT NOT NULL,
    budget DECIMAL(10, 2) NOT NULL,
    travel_style VARCHAR(100) NOT NULL,
    generated_plan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
