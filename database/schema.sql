CREATE DATABASE IF NOT EXISTS music_therapy_db;
USE music_therapy_db;

-- Patients table
CREATE TABLE IF NOT EXISTS patients (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    age INT,
    date_of_birth DATE,
    gender VARCHAR(20),
    height DOUBLE,
    weight DOUBLE,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_patient_id (patient_id),
    INDEX idx_email (email)
);

-- Medical conditions (Many-to-One with patients)
CREATE TABLE IF NOT EXISTS medical_conditions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    condition_name VARCHAR(100) NOT NULL,
    severity VARCHAR(50),
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    INDEX idx_patient_condition (patient_id, condition_name)
);

-- Foot issues (Many-to-One with patients)
CREATE TABLE IF NOT EXISTS foot_issues (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    issue VARCHAR(255) NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Physiological data
CREATE TABLE IF NOT EXISTS physiological_data (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    heart_rate INT,
    systolic_bp INT,
    diastolic_bp INT,
    gsr_value DOUBLE,
    body_temperature DOUBLE,
    heart_rate_variability DOUBLE,
    spo2 INT,
    foot_issue_flag BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    INDEX idx_patient_timestamp (patient_id, timestamp)
);

-- Therapy sessions
CREATE TABLE IF NOT EXISTS therapy_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id VARCHAR(50) UNIQUE NOT NULL,
    patient_id BIGINT NOT NULL,
    initial_anxiety ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL,
    final_anxiety ENUM('LOW', 'MEDIUM', 'HIGH'),
    foot_massage_recommended BOOLEAN DEFAULT FALSE,
    foot_massage_completed BOOLEAN DEFAULT FALSE,
    session_duration INT,
    patient_feedback TEXT,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    INDEX idx_session_id (session_id),
    INDEX idx_patient_sessions (patient_id, start_time)
);

-- Music tracks (Spotify cache)
CREATE TABLE IF NOT EXISTS music_tracks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    spotify_track_id VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    artist VARCHAR(255),
    album VARCHAR(255),
    genre VARCHAR(100),
    tempo INT,
    mood VARCHAR(50),
    duration INT,
    spotify_uri VARCHAR(255),
    preview_url VARCHAR(500),
    album_art_url VARCHAR(500),
    average_rating DOUBLE DEFAULT 0.0,
    play_count INT DEFAULT 0,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_spotify_id (spotify_track_id),
    INDEX idx_tempo (tempo)
);

-- Therapeutic tags (Many-to-Many with music_tracks)
CREATE TABLE IF NOT EXISTS therapeutic_tags (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    track_id BIGINT NOT NULL,
    tag VARCHAR(50) NOT NULL,
    FOREIGN KEY (track_id) REFERENCES music_tracks(id) ON DELETE CASCADE,
    INDEX idx_track_tag (track_id, tag)
);

-- Session tracks (Many-to-Many with therapy_sessions and music_tracks)
CREATE TABLE IF NOT EXISTS session_tracks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT NOT NULL,
    spotify_track_id VARCHAR(100) NOT NULL,
    play_order INT,
    played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES therapy_sessions(id) ON DELETE CASCADE,
    INDEX idx_session_tracks (session_id)
);
