USE music_therapy_db;

-- NOTE: body_temperature is stored in Fahrenheit (matches the mobile app input).
-- Run once on a fresh database (explicit ids 1-4 would collide on a second run).

-- Patient 1: Rajesh Kumar - Hypertension & Anxiety with Foot Issues
INSERT INTO patients VALUES 
(1, 'P001', 'Rajesh Kumar', 55, '1971-05-15', 'Male', 170.0, 75.0, 'rajesh.kumar@email.com', '+91-9820012345', NOW(), NOW());

INSERT INTO medical_conditions VALUES 
(NULL, 1, 'BP', 'Stage 2 Hypertension'),
(NULL, 1, 'Anxiety', 'Moderate');

INSERT INTO foot_issues VALUES 
(NULL, 1, 'Poor blood circulation'),
(NULL, 1, 'Mild swelling');

INSERT INTO physiological_data VALUES 
(NULL, 1, 98, 152, 95, 8.2, 98.8, 25.5, 96, TRUE, NOW());

-- Patient 2: Priya Sharma - Insomnia & Depression
INSERT INTO patients VALUES 
(2, 'P002', 'Priya Sharma', 42, '1984-08-22', 'Female', 160.0, 60.0, 'priya.sharma@email.com', '+91-9819954321', NOW(), NOW());

INSERT INTO medical_conditions VALUES 
(NULL, 2, 'Insomnia', 'Chronic'),
(NULL, 2, 'Depression', 'Mild to Moderate'),
(NULL, 2, 'Stress', 'High');

INSERT INTO physiological_data VALUES 
(NULL, 2, 76, 128, 84, 6.1, 98.4, 42.3, 98, FALSE, NOW());

-- Patient 3: Anil Desai - Diabetes with Foot Neuropathy
INSERT INTO patients VALUES 
(3, 'P003', 'Anil Desai', 62, '1964-11-10', 'Male', 165.0, 80.0, 'anil.desai@email.com', '+91-9821167890', NOW(), NOW());

INSERT INTO medical_conditions VALUES 
(NULL, 3, 'Diabetes', 'Type 2 (15 years)'),
(NULL, 3, 'BP', 'Stage 1 Hypertension'),
(NULL, 3, 'Stress', 'Moderate');

INSERT INTO foot_issues VALUES 
(NULL, 3, 'Diabetic neuropathy'),
(NULL, 3, 'Numbness in toes');

INSERT INTO physiological_data VALUES 
(NULL, 3, 88, 138, 88, 7.0, 99.0, 31.7, 95, TRUE, NOW());

-- Patient 4: Sneha Patel - Work Stress & Nervousness
INSERT INTO patients VALUES 
(4, 'P004', 'Sneha Patel', 28, '1998-03-05', 'Female', 158.0, 55.0, 'sneha.patel@email.com', '+91-9833311223', NOW(), NOW());

INSERT INTO medical_conditions VALUES 
(NULL, 4, 'Nervousness', 'Work-related'),
(NULL, 4, 'Anxiety', 'Mild');

INSERT INTO physiological_data VALUES 
(NULL, 4, 92, 125, 82, 5.5, 98.2, 38.9, 99, FALSE, NOW());

-- Sample music tracks
INSERT INTO music_tracks VALUES
(NULL, 'TRACK001', 'Ocean Waves Symphony', 'Nature Collection', 'Natural Sounds Vol 1', 'Nature Sounds', 45, 'Very Calm', 900, 'spotify:track:001', NULL, NULL, 4.8, 1245, NOW()),
(NULL, 'TRACK002', 'Raga Ananda Bhairavi', 'Pandit Ravi Shankar', 'Classical Healing', 'Indian Classical', 55, 'Peaceful', 1200, 'spotify:track:002', NULL, NULL, 4.9, 987, NOW()),
(NULL, 'TRACK003', 'Moonlight Meditation', 'Zen Masters', 'Deep Sleep', 'Ambient', 40, 'Sleepy', 1800, 'spotify:track:003', NULL, NULL, 4.7, 2134, NOW()),
(NULL, 'TRACK004', 'Morning Sunrise', 'Instrumental Ensemble', 'Uplifting Moments', 'Instrumental', 72, 'Motivational', 720, 'spotify:track:004', NULL, NULL, 4.6, 876, NOW()),
(NULL, 'TRACK005', 'Flute Serenity', 'Hariprasad Chaurasia', 'Classical Flute', 'Flute', 50, 'Relaxing', 900, 'spotify:track:005', NULL, NULL, 4.8, 1543, NOW());

-- Therapeutic tags
INSERT INTO therapeutic_tags VALUES
(NULL, 1, 'BP'), (NULL, 1, 'STRESS'), (NULL, 1, 'ANXIETY'),
(NULL, 2, 'ANXIETY'), (NULL, 2, 'BP'),
(NULL, 3, 'INSOMNIA'), (NULL, 3, 'STRESS'),
(NULL, 4, 'DEPRESSION'),
(NULL, 5, 'STRESS'), (NULL, 5, 'NERVOUSNESS');
