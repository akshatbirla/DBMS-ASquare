-- ============================================================================
-- Festora Campus Event Portal — PostgreSQL Triggers (festora_db)
-- Run after functions.sql
-- Total Triggers: 6 (across members, shows, orders, bookings, waitlist_entries)
-- Note: Seat capacity is enforced exclusively inside checkoutTransaction.js.
-- ============================================================================

-- 1. refresh_updated_at: Keeps updated_at current on members, shows, and orders
CREATE OR REPLACE FUNCTION fn_refresh_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_members_updated_at ON members;
CREATE TRIGGER trg_members_updated_at
BEFORE UPDATE ON members
FOR EACH ROW EXECUTE FUNCTION fn_refresh_updated_at();

DROP TRIGGER IF EXISTS trg_shows_updated_at ON shows;
CREATE TRIGGER trg_shows_updated_at
BEFORE UPDATE ON shows
FOR EACH ROW EXECUTE FUNCTION fn_refresh_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION fn_refresh_updated_at();

-- 2. log_show_changes: Writes INSERT/UPDATE/DELETE on shows to activity_log
CREATE OR REPLACE FUNCTION fn_log_show_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO activity_log (member_id, deed, thing_type, thing_id, note)
        VALUES (OLD.made_by, TG_OP, 'show', OLD.id, 'Show deleted: ' || OLD.headline);
        RETURN OLD;
    ELSE
        INSERT INTO activity_log (member_id, deed, thing_type, thing_id, note)
        VALUES (NEW.made_by, TG_OP, 'show', NEW.id, 'Show ' || LOWER(TG_OP) || ': ' || NEW.headline || ' [' || NEW.show_status || ']');
        RETURN NEW;
    END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_show_changes ON shows;
CREATE TRIGGER trg_log_show_changes
AFTER INSERT OR UPDATE OR DELETE ON shows
FOR EACH ROW EXECUTE FUNCTION fn_log_show_changes();

-- 3. log_booking_changes: Writes INSERT/UPDATE on bookings to activity_log
CREATE OR REPLACE FUNCTION fn_log_booking_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO activity_log (member_id, deed, thing_type, thing_id, note)
    VALUES (NEW.member_id, TG_OP, 'booking', NEW.id, 'Pass ' || NEW.pass_code || ' state=' || NEW.booking_state);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_booking_changes ON bookings;
CREATE TRIGGER trg_log_booking_changes
AFTER INSERT OR UPDATE ON bookings
FOR EACH ROW EXECUTE FUNCTION fn_log_booking_changes();

-- 4. alert_on_booking: Inserts an alert when a booking is created
CREATE OR REPLACE FUNCTION fn_alert_on_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_headline VARCHAR(200);
BEGIN
    SELECT headline INTO v_headline FROM shows WHERE id = NEW.show_id;
    INSERT INTO alerts (member_id, heading, body)
    VALUES (
        NEW.member_id,
        'Your pass is ready for ' || COALESCE(v_headline, 'Festora Show'),
        'Pass code ' || NEW.pass_code || ' is confirmed for ' || COALESCE(v_headline, 'your show') || '.'
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_alert_on_booking ON bookings;
CREATE TRIGGER trg_alert_on_booking
AFTER INSERT ON bookings
FOR EACH ROW EXECUTE FUNCTION fn_alert_on_booking();

-- 5. increment_promo_usage: Increments promo_codes.times_used when an order uses a promo
CREATE OR REPLACE FUNCTION fn_increment_promo_usage()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE promo_codes
    SET times_used = times_used + 1
    WHERE id = NEW.promo_id;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_increment_promo_usage ON orders;
CREATE TRIGGER trg_increment_promo_usage
AFTER INSERT ON orders
FOR EACH ROW
WHEN (NEW.promo_id IS NOT NULL)
EXECUTE FUNCTION fn_increment_promo_usage();

-- 6. alert_on_waitlist_offer: Alerts waiting guest when a seat is offered to them
CREATE OR REPLACE FUNCTION fn_alert_on_waitlist_offer()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_headline VARCHAR(200);
BEGIN
    SELECT headline INTO v_headline FROM shows WHERE id = NEW.show_id;
    INSERT INTO alerts (member_id, heading, body)
    VALUES (
        NEW.member_id,
        'Seat Offered: ' || COALESCE(v_headline, 'Festora Show'),
        'A seat just opened up for ' || COALESCE(v_headline, 'this show') || '. Book your pass now!'
    );
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_alert_on_waitlist_offer ON waitlist_entries;
CREATE TRIGGER trg_alert_on_waitlist_offer
AFTER UPDATE ON waitlist_entries
FOR EACH ROW
WHEN (NEW.wait_state = 'offered' AND OLD.wait_state IS DISTINCT FROM 'offered')
EXECUTE FUNCTION fn_alert_on_waitlist_offer();
