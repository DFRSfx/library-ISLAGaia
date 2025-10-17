-- Migration: Remove capa column from books table
-- Date: 2025-10-16
-- Description: Removes the capa (cover) column as the first image in the imagens array will be used as the cover

USE `biblioteca_universitaria`;

-- Remove capa column from books table
ALTER TABLE `books`
DROP COLUMN `capa`;
