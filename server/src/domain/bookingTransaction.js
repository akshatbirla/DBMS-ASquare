const crypto = require('crypto');
const { getClient } = require('../config/pool');
const ApiFail = require('../helpers/ApiFail');

function generatePassCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'FST-';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

/**
 * Critical PostgreSQL transaction for booking a show pass.
 * Locks the target show row with SELECT ... FOR UPDATE to prevent overbooking race conditions.
 */
async function createBookingTransaction(memberId, showId) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock the show row
    const showRes = await client.query(
      'SELECT * FROM shows WHERE id = $1 FOR UPDATE',
      [showId]
    );
    if (showRes.rows.length === 0) {
      await client.query('ROLLBACK');
      throw new ApiFail(404, 'Show not found');
    }

    const show = showRes.rows[0];

    // 2. Status & cutoff checks
    if (show.show_status === 'called_off') {
      await client.query('ROLLBACK');
      throw new ApiFail(400, 'Show is called off');
    }

    if (!['live', 'booking_open'].includes(show.show_status)) {
      await client.query('ROLLBACK');
      throw new ApiFail(400, 'Booking is not open for this show');
    }

    if (new Date() > new Date(show.booking_cutoff)) {
      await client.query('ROLLBACK');
      throw new ApiFail(400, 'Booking window has closed');
    }

    // 3. Duplicate booking check (active or previously cancelled row handling)
    const existingRes = await client.query(
      'SELECT id, booking_state FROM bookings WHERE member_id = $1 AND show_id = $2',
      [memberId, showId]
    );
    if (existingRes.rows.length > 0 && existingRes.rows[0].booking_state !== 'cancelled') {
      await client.query('ROLLBACK');
      throw new ApiFail(409, 'You already hold a pass for this show');
    }

    // 4. Capacity check using PostgreSQL function get_free_seats
    const freeRes = await client.query('SELECT get_free_seats($1) AS free_seats', [showId]);
    const freeSeats = freeRes.rows[0]?.free_seats ?? 0;
    if (freeSeats <= 0) {
      await client.query('ROLLBACK');
      throw new ApiFail(400, 'Show is sold out');
    }

    // 5. Generate unique pass_code (retry once on collision)
    let passCode = generatePassCode();
    const codeCheck = await client.query(
      'SELECT 1 FROM bookings WHERE pass_code = $1',
      [passCode]
    );
    if (codeCheck.rows.length > 0) {
      passCode = generatePassCode();
    }

    const payState = Number(show.ticket_price) === 0 ? 'free' : 'pending';

    let bookingRow;
    if (existingRes.rows.length > 0 && existingRes.rows[0].booking_state === 'cancelled') {
      // Re-activate previously cancelled booking for the same member+show pair
      const updRes = await client.query(
        `UPDATE bookings
         SET booking_state = 'booked',
             pay_state = $1,
             pass_code = $2,
             booked_on = NOW()
         WHERE id = $3
         RETURNING *`,
        [payState, passCode, existingRes.rows[0].id]
      );
      bookingRow = updRes.rows[0];
    } else {
      const insRes = await client.query(
        `INSERT INTO bookings (member_id, show_id, pass_code, booking_state, pay_state)
         VALUES ($1, $2, $3, 'booked', $4)
         RETURNING *`,
        [memberId, showId, passCode, payState]
      );
      bookingRow = insRes.rows[0];
    }

    // Note: trg_alert_on_booking fires on INSERT; for re-activated cancelled bookings insert alert explicitly
    if (existingRes.rows.length > 0) {
      await client.query(
        `INSERT INTO alerts (member_id, heading, body)
         VALUES ($1, $2, $3)`,
        [
          memberId,
          `Pass Confirmed: ${show.headline}`,
          `Your pass (${passCode}) is ready for ${show.headline}.`,
        ]
      );
    }

    await client.query('COMMIT');
    return { booking: bookingRow, show };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_rollbackErr) {
      // ignore rollback error if already rolled back
    }
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Transaction for cancelling a booking.
 * Only the booking owner or an admin may cancel, and only if show has not started.
 */
async function cancelBookingTransaction(bookingId, actor) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const res = await client.query(
      `SELECT b.*, s.headline, s.show_day, s.show_status
       FROM bookings b
       INNER JOIN shows s ON s.id = b.show_id
       WHERE b.id = $1
       FOR UPDATE OF b`,
      [bookingId]
    );

    if (res.rows.length === 0) {
      await client.query('ROLLBACK');
      throw new ApiFail(404, 'Booking not found');
    }

    const row = res.rows[0];

    if (actor.role !== 'admin' && row.member_id !== actor.id) {
      await client.query('ROLLBACK');
      throw new ApiFail(403, 'You can only cancel your own pass');
    }

    if (row.booking_state !== 'booked') {
      await client.query('ROLLBACK');
      throw new ApiFail(400, `Cannot cancel a booking in "${row.booking_state}" state`);
    }

    const today = new Date().toISOString().slice(0, 10);
    const showDay = new Date(row.show_day).toISOString().slice(0, 10);
    if (
      showDay < today ||
      ['happening', 'wrapped', 'called_off'].includes(row.show_status)
    ) {
      await client.query('ROLLBACK');
      throw new ApiFail(400, 'Cannot cancel after show has started, wrapped, or been called off');
    }

    const upd = await client.query(
      `UPDATE bookings
       SET booking_state = 'cancelled',
           pay_state = CASE WHEN pay_state = 'paid' THEN 'refunded' ELSE pay_state END
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );

    await client.query(
      `INSERT INTO alerts (member_id, heading, body)
       VALUES ($1, $2, $3)`,
      [
        row.member_id,
        `Pass Cancelled: ${row.headline}`,
        `Your pass (${row.pass_code}) for ${row.headline} has been cancelled.`,
      ]
    );

    await client.query('COMMIT');
    return upd.rows[0];
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_rollbackErr) {
      // ignore
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  createBookingTransaction,
  cancelBookingTransaction,
};
