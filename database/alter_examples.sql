-- ============================================================================
-- Festora Campus Event Portal — ALTER TABLE Migration Examples
-- Run immediately after schema.sql on festora_db.
-- Demonstrates PostgreSQL DDL ALTER operations (ADD CONSTRAINT, ADD COLUMN,
-- ALTER COLUMN TYPE [MODIFY equivalent], RENAME COLUMN, DROP CONSTRAINT).
-- ============================================================================

-- 1. ADD CONSTRAINT (Foreign Key): Link ticket_types.unlock_promo_id to promo_codes(id)
-- Effect: Enforces referential integrity for promo-unlocked hidden tickets; sets NULL if promo is deleted.
ALTER TABLE ticket_types
    DROP CONSTRAINT IF EXISTS fk_ticket_unlock_promo;
ALTER TABLE ticket_types
    ADD CONSTRAINT fk_ticket_unlock_promo
    FOREIGN KEY (unlock_promo_id) REFERENCES promo_codes(id) ON DELETE SET NULL;

-- 2. ADD COLUMN ... DEFAULT: Add optional is_featured flag to shows
-- Effect: Existing rows automatically receive FALSE without rewriting table data.
ALTER TABLE shows
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE;

-- 3. ALTER COLUMN TYPE (PostgreSQL equivalent of MySQL MODIFY): Widen phone column from VARCHAR(15) to VARCHAR(20)
-- Effect: Allows international / +91-spaced phone numbers without truncating existing rows.
ALTER TABLE members
    ALTER COLUMN phone TYPE VARCHAR(20);

-- 4. ADD CONSTRAINT (CHECK): Ensure pass_code is at least 6 characters long
-- Effect: Guards against malformed short pass codes at the database level.
ALTER TABLE bookings
    DROP CONSTRAINT IF EXISTS chk_pass_code_length;
ALTER TABLE bookings
    ADD CONSTRAINT chk_pass_code_length CHECK (char_length(pass_code) >= 6);

-- 5. Demonstration of RENAME COLUMN & DROP COLUMN (safe temporary demo column so app queries never break)
ALTER TABLE venues ADD COLUMN IF NOT EXISTS temp_landmark TEXT;
ALTER TABLE venues RENAME COLUMN temp_landmark TO landmark_note;
ALTER TABLE venues DROP COLUMN IF EXISTS landmark_note;

-- 6. Demonstration of DROP CONSTRAINT + re-add on tags.tag_colour default
ALTER TABLE tags ALTER COLUMN tag_colour SET DEFAULT '#FFB020';
