-- Migration: Add stock column to books table
-- Date: 2025-01-21
-- Description: Adds a stock column to track available copies of each book

-- Add stock column (default 0)
ALTER TABLE books
ADD COLUMN stock INT DEFAULT 0 AFTER disponibilidade_status;

-- Update existing books to have stock = 1 as default
UPDATE books SET stock = 1;

-- Make sure stock cannot be negative
ALTER TABLE books
ADD CONSTRAINT chk_stock_positive CHECK (stock >= 0);
