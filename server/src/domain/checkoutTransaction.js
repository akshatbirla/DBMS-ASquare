const crypto = require('crypto');
const { getClient } = require('../config/pool');
const ApiFail = require('../helpers/ApiFail');

const TAX_RATE = Number(process.env.FESTORA_TAX_RATE || 0);

function generatePassCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'FST-';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

async function promoteOldestWaitlist(client, showId, showHeadline) {
  const waitRes = await client.query(
    `SELECT * FROM waitlist_entries
     WHERE show_id = $1 AND wait_state = 'waiting'
     ORDER BY joined_at ASC
     LIMIT 1
     FOR UPDATE`,
    [showId]
  );
  if (waitRes.rows.length > 0) {
    const entry = waitRes.rows[0];
    await client.query(
      `UPDATE waitlist_entries SET wait_state = 'offered' WHERE id = $1`,
      [entry.id]
    );
    await client.query(
      `INSERT INTO alerts (member_id, heading, body)
       VALUES ($1, $2, $3)`,
      [
        entry.member_id,
        `Seat Offered: ${showHeadline}`,
        `A seat opened up for ${showHeadline}. Head to the show page to claim your pass!`,
      ]
    );
  }
}

/**
 * Atomic PostgreSQL Checkout Transaction (Section 7).
 * Locks show row first, then ticket_types in sorted ID order to prevent deadlocks.
 */
async function executeCheckoutTransaction(memberId, payload) {
  const {
    show_id: showId,
    show_date_id: showDateId = null,
    items = [],
    addons = [],
    answers = [],
    promo_code: promoCode = '',
    waitlist_if_full: waitlistIfFull = false,
    marketing_opt_in: marketingOptIn = false,
  } = payload;

  const client = await getClient();
  try {
    await client.query('BEGIN');

    // 1. Lock the show row
    const showRes = await client.query('SELECT * FROM shows WHERE id = $1 FOR UPDATE', [showId]);
    if (showRes.rows.length === 0) {
      await client.query('ROLLBACK');
      throw new ApiFail(404, 'Show not found');
    }
    const show = showRes.rows[0];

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

    // 2. Validate promo if supplied (lock promo row)
    let promo = null;
    if (promoCode && promoCode.trim()) {
      const pCheck = await client.query(
        'SELECT * FROM validate_promo($1, $2)',
        [promoCode.trim(), showId]
      );
      const pv = pCheck.rows[0];
      if (!pv || !pv.is_valid) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, pv?.reason || 'Invalid promo code');
      }
      const pLock = await client.query('SELECT * FROM promo_codes WHERE id = $1 FOR UPDATE', [
        pv.promo_id,
      ]);
      promo = pLock.rows[0];
      if (promo.usage_limit !== null && promo.times_used >= promo.usage_limit) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, 'Promo code usage limit reached');
      }
    }

    // 3. Lock & validate requested ticket types in deterministic ID order (deadlock avoidance)
    const sortedItems = [...items].sort((a, b) =>
      String(a.ticket_type_id).localeCompare(String(b.ticket_type_id))
    );

    let totalQty = 0;
    let ticketSubtotal = 0;
    const resolvedItems = [];

    for (const reqItem of sortedItems) {
      const ttRes = await client.query(
        'SELECT * FROM ticket_types WHERE id = $1 AND show_id = $2 FOR UPDATE',
        [reqItem.ticket_type_id, showId]
      );
      if (ttRes.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, 'Invalid ticket type for this show');
      }
      const tt = ttRes.rows[0];
      const now = new Date();
      if (tt.sale_start && now < new Date(tt.sale_start)) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, `Sales for "${tt.ticket_name}" have not started yet`);
      }
      if (tt.sale_end && now > new Date(tt.sale_end)) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, `Sales for "${tt.ticket_name}" have ended`);
      }
      if (tt.is_hidden) {
        if (!promo || tt.unlock_promo_id !== promo.id) {
          await client.query('ROLLBACK');
          throw new ApiFail(400, `Ticket "${tt.ticket_name}" requires a valid unlock promo code`);
        }
      }

      const qty = Number(reqItem.quantity);
      if (qty > tt.per_order_limit) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, `Max ${tt.per_order_limit} per order for "${tt.ticket_name}"`);
      }

      const remRes = await client.query('SELECT get_ticket_remaining($1) AS rem', [tt.id]);
      const remaining = remRes.rows[0]?.rem ?? 0;

      // Duplicate check for (member, show, ticket_type)
      const dupRes = await client.query(
        `SELECT id, booking_state FROM bookings
         WHERE member_id = $1 AND show_id = $2 AND ticket_type_id = $3`,
        [memberId, showId, tt.id]
      );
      if (dupRes.rows.length > 0 && dupRes.rows[0].booking_state !== 'cancelled') {
        await client.query('ROLLBACK');
        throw new ApiFail(409, `You already hold a pass for "${tt.ticket_name}"`);
      }

      let unitPrice = Number(tt.price);
      if (tt.ticket_kind === 'donation') {
        const dAmt = Number(reqItem.donation_amount ?? tt.price);
        const minD = Number(tt.min_donation ?? 0);
        const maxD = tt.max_donation !== null ? Number(tt.max_donation) : Number.MAX_SAFE_INTEGER;
        if (dAmt < minD || dAmt > maxD) {
          await client.query('ROLLBACK');
          throw new ApiFail(
            400,
            `Donation for "${tt.ticket_name}" must be between ₹${minD} and ₹${maxD}`
          );
        }
        unitPrice = dAmt;
      }

      if (qty > remaining) {
        // Check if show itself is sold out and guest opted into waitlist
        const freeRes = await client.query('SELECT get_free_seats($1) AS free', [showId]);
        const freeSeats = freeRes.rows[0]?.free ?? 0;
        if (freeSeats <= 0 && waitlistIfFull) {
          await client.query(
            `INSERT INTO waitlist_entries (member_id, show_id, ticket_type_id, wait_state)
             VALUES ($1, $2, $3, 'waiting')
             ON CONFLICT (member_id, show_id) DO UPDATE SET wait_state = 'waiting', joined_at = NOW()`,
            [memberId, showId, tt.id]
          );
          await client.query('COMMIT');
          return {
            status: 'waitlisted',
            message: 'Show is sold out. You have been added to the waitlist!',
          };
        }
        await client.query('ROLLBACK');
        throw new ApiFail(400, `"${tt.ticket_name}" has only ${remaining} left`);
      }

      totalQty += qty;
      const lineTotal = unitPrice * qty;
      ticketSubtotal += lineTotal;
      resolvedItems.push({
        ticket: tt,
        quantity: qty,
        unitPrice,
        lineTotal,
        cancelledBookingId:
          dupRes.rows[0]?.booking_state === 'cancelled' ? dupRes.rows[0].id : null,
      });
    }

    // 4. Shared show capacity check
    const freeRes = await client.query('SELECT get_free_seats($1) AS free', [showId]);
    const freeSeats = freeRes.rows[0]?.free ?? 0;
    if (totalQty > freeSeats) {
      if (waitlistIfFull) {
        await client.query(
          `INSERT INTO waitlist_entries (member_id, show_id, ticket_type_id, wait_state)
           VALUES ($1, $2, $3, 'waiting')
           ON CONFLICT (member_id, show_id) DO UPDATE SET wait_state = 'waiting', joined_at = NOW()`,
          [memberId, showId, resolvedItems[0]?.ticket?.id || null]
        );
        await client.query('COMMIT');
        return {
          status: 'waitlisted',
          message: 'Not enough seats left. You have been added to the waitlist!',
        };
      }
      await client.query('ROLLBACK');
      throw new ApiFail(400, freeSeats <= 0 ? 'Show is sold out' : `Only ${freeSeats} seats left`);
    }

    // 5. Validate & price addons from DB (never trust client price)
    let addonSubtotal = 0;
    const resolvedAddons = [];
    for (const reqAddon of addons) {
      const qty = Number(reqAddon.quantity || 0);
      if (qty <= 0) continue;
      const aRes = await client.query(
        'SELECT * FROM addons WHERE id = $1 AND show_id = $2 FOR UPDATE',
        [reqAddon.addon_id, showId]
      );
      if (aRes.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, 'Invalid add-on selected');
      }
      const addon = aRes.rows[0];
      if (addon.stock_limit !== null && qty > addon.stock_limit) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, `Not enough stock for "${addon.addon_name}"`);
      }
      if (addon.stock_limit !== null) {
        await client.query('UPDATE addons SET stock_limit = stock_limit - $1 WHERE id = $2', [
          qty,
          addon.id,
        ]);
      }
      const price = Number(addon.addon_price);
      addonSubtotal += price * qty;
      resolvedAddons.push({ addon, quantity: qty, unitPrice: price });
    }

    // 6. Validate required registration questions
    const qRes = await client.query(
      'SELECT * FROM registration_questions WHERE show_id = $1 ORDER BY sort_order ASC',
      [showId]
    );
    const answerMap = new Map(
      (answers || []).map((a) => [a.question_id, String(a.answer_text || '').trim()])
    );
    for (const q of qRes.rows) {
      const val = answerMap.get(q.id);
      if (q.is_required && !val) {
        await client.query('ROLLBACK');
        throw new ApiFail(400, `Please answer required question: "${q.question_text}"`);
      }
    }

    // 7. Compute totals
    const subtotal = Number((ticketSubtotal + addonSubtotal).toFixed(2));
    let discountAmount = 0;
    if (promo) {
      if (promo.discount_kind === 'percent') {
        discountAmount = Number(((subtotal * Number(promo.discount_value)) / 100).toFixed(2));
      } else {
        discountAmount = Math.min(subtotal, Number(promo.discount_value));
      }
    }
    const taxable = Math.max(subtotal - discountAmount, 0);
    const taxAmount = Number(((taxable * TAX_RATE) / 100).toFixed(2));
    const totalAmount = Number((taxable + taxAmount).toFixed(2));

    const payState = totalAmount === 0 ? 'free' : 'pending';
    const payMethod = totalAmount === 0 ? 'free' : 'offline';

    // 8. Insert Order
    const orderRes = await client.query(
      `INSERT INTO orders (
         member_id, show_id, promo_id, subtotal, discount_amount, tax_amount,
         total_amount, pay_state, pay_method, marketing_opt_in
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        memberId,
        showId,
        promo ? promo.id : null,
        subtotal,
        discountAmount,
        taxAmount,
        totalAmount,
        payState,
        payMethod,
        Boolean(marketingOptIn),
      ]
    );
    const order = orderRes.rows[0];

    if (marketingOptIn) {
      await client.query('UPDATE members SET marketing_opt_in = TRUE WHERE id = $1', [memberId]);
    }

    // 9. Insert Order Items, Bookings, Booking Addons & Answers
    const createdBookings = [];
    for (const item of resolvedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, ticket_type_id, quantity, unit_price, line_total)
         VALUES ($1, $2, $3, $4, $5)`,
        [order.id, item.ticket.id, item.quantity, item.unitPrice, item.lineTotal]
      );

      let passCode = generatePassCode();
      const codeClash = await client.query('SELECT 1 FROM bookings WHERE pass_code = $1', [
        passCode,
      ]);
      if (codeClash.rows.length > 0) {
        passCode = generatePassCode();
      }

      let bookingRow;
      if (item.cancelledBookingId) {
        const upd = await client.query(
          `UPDATE bookings
           SET booking_state = 'booked',
               pay_state = $1,
               pass_code = $2,
               order_id = $3,
               show_date_id = $4,
               booked_on = NOW()
           WHERE id = $5
           RETURNING *`,
          [payState, passCode, order.id, showDateId, item.cancelledBookingId]
        );
        bookingRow = upd.rows[0];
        await client.query(
          `INSERT INTO alerts (member_id, heading, body) VALUES ($1, $2, $3)`,
          [
            memberId,
            `Your pass is ready for ${show.headline}`,
            `Pass code ${passCode} is confirmed for ${show.headline}.`,
          ]
        );
      } else {
        const ins = await client.query(
          `INSERT INTO bookings (
             member_id, show_id, show_date_id, order_id, ticket_type_id,
             pass_code, booking_state, pay_state
           )
           VALUES ($1, $2, $3, $4, $5, $6, 'booked', $7)
           RETURNING *`,
          [memberId, showId, showDateId, order.id, item.ticket.id, passCode, payState]
        );
        bookingRow = ins.rows[0];
      }

      createdBookings.push({
        ...bookingRow,
        ticket_name: item.ticket.ticket_name,
        quantity: item.quantity,
      });
    }

    const primaryBookingId = createdBookings[0]?.id;
    if (primaryBookingId) {
      for (const a of resolvedAddons) {
        await client.query(
          `INSERT INTO booking_addons (booking_id, addon_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4)`,
          [primaryBookingId, a.addon.id, a.quantity, a.unitPrice]
        );
      }
      for (const q of qRes.rows) {
        const ans = answerMap.get(q.id);
        if (ans) {
          await client.query(
            `INSERT INTO registration_answers (booking_id, question_id, answer_text)
             VALUES ($1, $2, $3)
             ON CONFLICT (booking_id, question_id) DO UPDATE SET answer_text = EXCLUDED.answer_text`,
            [primaryBookingId, q.id, ans]
          );
        }
      }
    }

    // Mark waitlist entry converted if member was offered/waiting
    await client.query(
      `UPDATE waitlist_entries
       SET wait_state = 'converted'
       WHERE member_id = $1 AND show_id = $2 AND wait_state IN ('waiting', 'offered')`,
      [memberId, showId]
    );

    await client.query('COMMIT');
    return {
      status: 'confirmed',
      order,
      bookings: createdBookings,
      show,
    };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_e) {
      // ignore
    }
    throw err;
  } finally {
    client.release();
  }
}

async function cancelBookingTransaction(bookingId, actor) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const res = await client.query(
      `SELECT b.*, s.headline, s.show_status,
              (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day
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
    const showDay = row.show_day ? new Date(row.show_day).toISOString().slice(0, 10) : today;
    if (showDay < today || ['happening', 'wrapped', 'called_off'].includes(row.show_status)) {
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
      `INSERT INTO alerts (member_id, heading, body) VALUES ($1, $2, $3)`,
      [
        row.member_id,
        `Pass Cancelled: ${row.headline}`,
        `Your pass (${row.pass_code}) for ${row.headline} has been cancelled.`,
      ]
    );

    await promoteOldestWaitlist(client, row.show_id, row.headline);

    await client.query('COMMIT');
    return upd.rows[0];
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_e) {
      // ignore
    }
    throw err;
  } finally {
    client.release();
  }
}

async function refundOrderTransaction(orderId, actorId, { amount, kind, reason }) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const oRes = await client.query(
      `SELECT o.*, s.headline
       FROM orders o
       INNER JOIN shows s ON s.id = o.show_id
       WHERE o.id = $1
       FOR UPDATE OF o`,
      [orderId]
    );
    if (oRes.rows.length === 0) {
      await client.query('ROLLBACK');
      throw new ApiFail(404, 'Order not found');
    }
    const order = oRes.rows[0];

    if (Number(amount) > Number(order.total_amount)) {
      await client.query('ROLLBACK');
      throw new ApiFail(400, 'Refund amount cannot exceed order total');
    }

    const refRes = await client.query(
      `INSERT INTO refunds (order_id, refund_amount, refund_kind, reason, processed_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [orderId, Number(amount), kind, reason || null, actorId]
    );

    const nextPayState = kind === 'full' ? 'refunded' : 'partially_refunded';
    const updOrder = await client.query(
      `UPDATE orders SET pay_state = $1 WHERE id = $2 RETURNING *`,
      [nextPayState, orderId]
    );

    if (kind === 'full') {
      await client.query(
        `UPDATE bookings
         SET booking_state = 'cancelled', pay_state = 'refunded'
         WHERE order_id = $1 AND booking_state = 'booked'`,
        [orderId]
      );
      await promoteOldestWaitlist(client, order.show_id, order.headline);
    }

    await client.query(
      `INSERT INTO alerts (member_id, heading, body) VALUES ($1, $2, $3)`,
      [
        order.member_id,
        `Refund Processed (${kind})`,
        `A ${kind} refund of ₹${Number(amount).toFixed(2)} was processed for ${order.headline}.`,
      ]
    );

    await client.query('COMMIT');
    return { order: updOrder.rows[0], refund: refRes.rows[0] };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch (_e) {
      // ignore
    }
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  executeCheckoutTransaction,
  cancelBookingTransaction,
  refundOrderTransaction,
  generatePassCode,
};
