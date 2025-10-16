-- Migration: Add imagens column to books table
-- Date: 2025-10-16
-- Description: Adds a JSON column to store multiple images for books

USE `biblioteca_universitaria`;

-- Add imagens column to store additional book images as JSON
ALTER TABLE `books`
ADD COLUMN `imagens` LONGTEXT DEFAULT NULL
COMMENT 'JSON array of additional book images (base64 or URLs)';

-- Optional: Add CHECK constraint to ensure valid JSON (MySQL 8.0.19+/MariaDB 10.4.3+)
-- ALTER TABLE `books`
-- ADD CONSTRAINT `chk_imagens_json` CHECK (imagens IS NULL OR JSON_VALID(imagens));
