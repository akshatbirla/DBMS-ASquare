const express = require('express');
const { query, getClient } = require('../config/pool');
const { verifyMemberToken } = require('../config/tokens');
const requireAuth = require('../guards/requireAuth');
const requireRole = require('../guards/requireRole');
const wrapAsync = require('../helpers/wrapAsync');
const ApiFail = require('../helpers/ApiFail');
const {
  createShowRules,
  updateShowAdminRules,
  updateShowCrewRules,
} = require('../checks/showCheck');

const router = express.Router();
const PUBLIC_STATUSES = ['live', 'booking_open', 'booking_closed', 'happening', 'wrapped'];

function tryReadToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  try {
    return verifyMemberToken(authHeader.slice(7).trim());
  } catch (_err) {
    return null;
  }
}

async function isCrewAssigned(showId, crewId) {
  const { rows } = await query(
    'SELECT 1 FROM show_crew WHERE show_id = $1 AND crew_id = $2',
    [showId, crewId]
  );
  return rows.length > 0;
}

// GET /api/shows
router.get(
  '/',
  wrapAsync(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const offset = (page - 1) * limit;
    const q = (req.query.q || '').trim();
    const tag = (req.query.tag || '').trim();
    const status = (req.query.status || '').trim();
    const day = (req.query.day || '').trim();
    const sort = (req.query.sort || 'day_asc').trim();
    const scope = (req.query.scope || 'public').trim();

    const caller = tryReadToken(req);
    const conditions = [];
    const params = [];

    if (scope === 'control' && caller?.role === 'admin') {
      // admin sees all
    } else if (scope === 'crew' && caller?.role === 'crew') {
      params.push(caller.id);
      conditions.push(
        `EXISTS (SELECT 1 FROM show_crew sc WHERE sc.show_id = s.id AND sc.crew_id = $${params.length})`
      );
    } else {
      params.push(PUBLIC_STATUSES);
      conditions.push(`s.show_status = ANY($${params.length}::text[])`);
    }

    if (q) {
      params.push(`%${q}%`);
      conditions.push(
        `(s.headline ILIKE $${params.length} OR s.details ILIKE $${params.length} OR s.place ILIKE $${params.length})`
      );
    }
    if (tag) {
      params.push(tag);
      conditions.push(
        `(t.id::text = $${params.length} OR LOWER(t.tag_name) = LOWER($${params.length}))`
      );
    }
    if (status) {
      params.push(status);
      conditions.push(`s.show_status = $${params.length}`);
    }
    if (day) {
      params.push(day);
      conditions.push(
        `EXISTS (SELECT 1 FROM show_dates sd2 WHERE sd2.show_id = s.id AND sd2.show_day = $${params.length})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    let orderBy = 'show_day ASC NULLS LAST, s.created_at DESC';
    if (sort === 'day_desc') orderBy = 'show_day DESC NULLS LAST, s.created_at DESC';
    if (sort === 'headline') orderBy = 's.headline ASC';

    const countRes = await query(
      `SELECT COUNT(*)::INT AS total
       FROM shows s
       INNER JOIN tags t ON t.id = s.tag_id
       ${whereClause}`,
      params
    );
    const total = countRes.rows[0].total;

    const listParams = [...params, limit, offset];
    const { rows } = await query(
      `SELECT
         s.*,
         t.tag_name,
         t.tag_colour,
         o.org_name,
         o.slug AS organizer_slug,
         v.venue_name,
         v.is_online,
         (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day,
         (SELECT sd.gates_open FROM show_dates sd WHERE sd.show_id = s.id ORDER BY sd.show_day ASC LIMIT 1) AS gates_open,
         (SELECT sd.gates_close FROM show_dates sd WHERE sd.show_id = s.id ORDER BY sd.show_day ASC LIMIT 1) AS gates_close,
         get_free_seats(s.id) AS free_seats,
         (s.seat_limit - get_free_seats(s.id)) AS live_bookings
       FROM shows s
       INNER JOIN tags t ON t.id = s.tag_id
       LEFT JOIN organizers o ON o.id = s.organizer_id
       LEFT JOIN venues v ON v.id = s.venue_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    res.json({
      ok: true,
      data: rows,
      pageInfo: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  })
);

// GET /api/shows/:id
router.get(
  '/:id',
  wrapAsync(async (req, res) => {
    const caller = tryReadToken(req);

    const { rows } = await query(
      `SELECT
         s.*,
         t.tag_name,
         t.tag_colour,
         o.org_name,
         o.slug AS organizer_slug,
         o.bio AS organizer_bio,
         o.logo_url AS organizer_logo,
         v.venue_name,
         v.address AS venue_address,
         v.city AS venue_city,
         v.is_online,
         v.meeting_link,
         m.display_name AS maker_name,
         get_free_seats(s.id) AS free_seats,
         (s.seat_limit - get_free_seats(s.id)) AS live_bookings
       FROM shows s
       INNER JOIN tags t ON t.id = s.tag_id
       INNER JOIN members m ON m.id = s.made_by
       LEFT JOIN organizers o ON o.id = s.organizer_id
       LEFT JOIN venues v ON v.id = s.venue_id
       WHERE s.id = $1`,
      [req.params.id]
    );

    if (rows.length === 0) throw new ApiFail(404, 'Show not found');
    const show = rows[0];

    if (!PUBLIC_STATUSES.includes(show.show_status)) {
      const isAdmin = caller?.role === 'admin';
      const isAssignedCrew = caller?.role === 'crew' && (await isCrewAssigned(show.id, caller.id));
      if (!isAdmin && !isAssignedCrew) throw new ApiFail(404, 'Show not found');
    }

    const [datesRes, crewRes, ticketsRes, addonsRes, questionsRes] = await Promise.all([
      query('SELECT * FROM show_dates WHERE show_id = $1 ORDER BY show_day ASC, gates_open ASC', [
        show.id,
      ]),
      query(
        `SELECT m.id, m.display_name, m.email, sc.picked_at
         FROM show_crew sc
         INNER JOIN members m ON m.id = sc.crew_id
         WHERE sc.show_id = $1
         ORDER BY m.display_name ASC`,
        [show.id]
      ),
      query(
        `SELECT tt.*, get_ticket_remaining(tt.id) AS remaining
         FROM ticket_types tt
         WHERE tt.show_id = $1
         ORDER BY tt.sort_order ASC, tt.price ASC`,
        [show.id]
      ),
      query('SELECT * FROM addons WHERE show_id = $1 ORDER BY addon_price ASC', [show.id]),
      query(
        'SELECT * FROM registration_questions WHERE show_id = $1 ORDER BY sort_order ASC',
        [show.id]
      ),
    ]);

    const visibleTickets =
      caller?.role === 'admin'
        ? ticketsRes.rows
        : ticketsRes.rows.filter((tt) => !tt.is_hidden);

    res.json({
      ok: true,
      data: {
        ...show,
        show_day: datesRes.rows[0]?.show_day || null,
        gates_open: datesRes.rows[0]?.gates_open || null,
        gates_close: datesRes.rows[0]?.gates_close || null,
        dates: datesRes.rows,
        crew: crewRes.rows,
        ticket_types: visibleTickets,
        addons: addonsRes.rows,
        questions: questionsRes.rows,
      },
    });
  })
);

// POST /api/shows (admin — creates show + optional dates, tickets, addons, questions, crew)
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  createShowRules,
  wrapAsync(async (req, res) => {
    const {
      headline,
      details,
      tag_id,
      organizer_id,
      venue_id,
      place,
      seat_limit,
      booking_cutoff,
      ticket_price,
      poster_url,
      lineup,
      schedule_note,
      show_status,
      dates = [],
      ticket_types = [],
      addons = [],
      questions = [],
      crew_ids = [],
    } = req.body;

    const client = await getClient();
    try {
      await client.query('BEGIN');

      let orgId = organizer_id || null;
      if (!orgId) {
        const orgRes = await client.query('SELECT id FROM organizers ORDER BY created_at ASC LIMIT 1');
        orgId = orgRes.rows[0]?.id || null;
      }

      const showRes = await client.query(
        `INSERT INTO shows (
           headline, details, tag_id, organizer_id, venue_id, place, seat_limit,
           booking_cutoff, ticket_price, poster_url, lineup, schedule_note,
           show_status, is_recurring, made_by
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         RETURNING *`,
        [
          headline,
          details,
          tag_id,
          orgId,
          venue_id || null,
          place,
          Number(seat_limit),
          booking_cutoff,
          Number(ticket_price || 0),
          poster_url || null,
          lineup || null,
          schedule_note || null,
          show_status || 'idea',
          dates.length > 1,
          req.member.id,
        ]
      );
      const show = showRes.rows[0];

      // Insert dates
      const effectiveDates =
        dates.length > 0
          ? dates
          : req.body.show_day
            ? [
                {
                  show_day: req.body.show_day,
                  gates_open: req.body.gates_open || '18:00',
                  gates_close: req.body.gates_close || '22:00',
                  date_capacity: Number(seat_limit),
                },
              ]
            : [];

      for (const d of effectiveDates) {
        if (!d.show_day) continue;
        await client.query(
          `INSERT INTO show_dates (show_id, show_day, gates_open, gates_close, date_capacity)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            show.id,
            d.show_day,
            d.gates_open || '18:00',
            d.gates_close || '22:00',
            d.date_capacity ? Number(d.date_capacity) : Number(seat_limit),
          ]
        );
      }

      // Insert ticket types (at least 1 default if none provided)
      const effectiveTickets =
        ticket_types.length > 0
          ? ticket_types
          : [
              {
                ticket_name: Number(ticket_price) === 0 ? 'General Free Pass' : 'Standard Pass',
                ticket_kind: Number(ticket_price) === 0 ? 'free' : 'paid',
                price: Number(ticket_price || 0),
                quantity_limit: Number(seat_limit),
                per_order_limit: 5,
              },
            ];

      for (let i = 0; i < effectiveTickets.length; i += 1) {
        const tt = effectiveTickets[i];
        await client.query(
          `INSERT INTO ticket_types (
             show_id, ticket_name, ticket_kind, price, min_donation, max_donation,
             quantity_limit, per_order_limit, is_hidden, sort_order
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            show.id,
            tt.ticket_name,
            tt.ticket_kind || 'paid',
            tt.ticket_kind === 'free' ? 0 : Number(tt.price || 0),
            tt.min_donation ? Number(tt.min_donation) : null,
            tt.max_donation ? Number(tt.max_donation) : null,
            tt.quantity_limit ? Number(tt.quantity_limit) : null,
            tt.per_order_limit ? Number(tt.per_order_limit) : 10,
            Boolean(tt.is_hidden),
            i + 1,
          ]
        );
      }

      for (const a of addons) {
        if (!a.addon_name) continue;
        await client.query(
          `INSERT INTO addons (show_id, addon_name, addon_price, stock_limit)
           VALUES ($1, $2, $3, $4)`,
          [show.id, a.addon_name, Number(a.addon_price || 0), a.stock_limit ? Number(a.stock_limit) : null]
        );
      }

      for (let i = 0; i < questions.length; i += 1) {
        const q = questions[i];
        if (!q.question_text) continue;
        await client.query(
          `INSERT INTO registration_questions (show_id, question_text, question_kind, choices, is_required, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [show.id, q.question_text, q.question_kind || 'text', q.choices || null, Boolean(q.is_required), i + 1]
        );
      }

      for (const crewId of crew_ids) {
        await client.query(
          `INSERT INTO show_crew (show_id, crew_id, picked_by)
           VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
          [show.id, crewId, req.member.id]
        );
      }

      await client.query('COMMIT');
      res.status(201).json({ ok: true, data: show });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// POST /api/shows/:id/duplicate (admin — copies show, dates +7 days, tickets, addons, questions; status idea)
router.post(
  '/:id/duplicate',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const client = await getClient();
    try {
      await client.query('BEGIN');
      const srcRes = await client.query('SELECT * FROM shows WHERE id = $1', [req.params.id]);
      if (srcRes.rows.length === 0) {
        await client.query('ROLLBACK');
        throw new ApiFail(404, 'Show not found');
      }
      const s = srcRes.rows[0];
      const newCutoff = new Date(new Date(s.booking_cutoff).getTime() + 7 * 86400000);

      const copyRes = await client.query(
        `INSERT INTO shows (
           headline, details, tag_id, organizer_id, venue_id, place, seat_limit,
           booking_cutoff, ticket_price, poster_url, lineup, schedule_note,
           show_status, is_recurring, made_by
         )
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'idea',$13,$14)
         RETURNING *`,
        [
          `${s.headline} (Copy)`,
          s.details,
          s.tag_id,
          s.organizer_id,
          s.venue_id,
          s.place,
          s.seat_limit,
          newCutoff.toISOString(),
          s.ticket_price,
          s.poster_url,
          s.lineup,
          s.schedule_note,
          s.is_recurring,
          req.member.id,
        ]
      );
      const copy = copyRes.rows[0];

      await client.query(
        `INSERT INTO show_dates (show_id, show_day, gates_open, gates_close, date_capacity)
         SELECT $1, (show_day + INTERVAL '7 days')::date, gates_open, gates_close, date_capacity
         FROM show_dates WHERE show_id = $2`,
        [copy.id, s.id]
      );

      await client.query(
        `INSERT INTO ticket_types (show_id, ticket_name, ticket_kind, price, min_donation, max_donation, quantity_limit, per_order_limit, is_hidden, sort_order)
         SELECT $1, ticket_name, ticket_kind, price, min_donation, max_donation, quantity_limit, per_order_limit, is_hidden, sort_order
         FROM ticket_types WHERE show_id = $2`,
        [copy.id, s.id]
      );

      await client.query(
        `INSERT INTO addons (show_id, addon_name, addon_price, stock_limit)
         SELECT $1, addon_name, addon_price, stock_limit
         FROM addons WHERE show_id = $2`,
        [copy.id, s.id]
      );

      await client.query(
        `INSERT INTO registration_questions (show_id, question_text, question_kind, choices, is_required, sort_order)
         SELECT $1, question_text, question_kind, choices, is_required, sort_order
         FROM registration_questions WHERE show_id = $2`,
        [copy.id, s.id]
      );

      await client.query('COMMIT');
      res.status(201).json({ ok: true, data: copy });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  })
);

// PUT /api/shows/:id
router.put(
  '/:id',
  requireAuth,
  requireRole('admin', 'crew'),
  (req, res, next) => {
    const rules = req.member.role === 'admin' ? updateShowAdminRules : updateShowCrewRules;
    return Promise.all(rules.slice(0, -1).map((r) => r.run(req))).then(() =>
      rules[rules.length - 1](req, res, next)
    );
  },
  wrapAsync(async (req, res) => {
    const { rows: existingRows } = await query('SELECT * FROM shows WHERE id = $1', [req.params.id]);
    if (existingRows.length === 0) throw new ApiFail(404, 'Show not found');
    const existing = existingRows[0];

    if (req.member.role === 'crew') {
      const assigned = await isCrewAssigned(existing.id, req.member.id);
      if (!assigned) throw new ApiFail(403, 'You are not assigned to this show');

      const { rows } = await query(
        `UPDATE shows SET details = $1, place = $2 WHERE id = $3 RETURNING *`,
        [req.body.details ?? existing.details, req.body.place ?? existing.place, existing.id]
      );
      return res.json({ ok: true, data: rows[0] });
    }

    const { rows } = await query(
      `UPDATE shows
       SET headline = $1, details = $2, tag_id = $3, venue_id = $4, place = $5,
           seat_limit = $6, booking_cutoff = $7, ticket_price = $8, poster_url = $9,
           lineup = $10, schedule_note = $11
       WHERE id = $12
       RETURNING *`,
      [
        req.body.headline ?? existing.headline,
        req.body.details ?? existing.details,
        req.body.tag_id ?? existing.tag_id,
        req.body.venue_id !== undefined ? req.body.venue_id || null : existing.venue_id,
        req.body.place ?? existing.place,
        req.body.seat_limit !== undefined ? Number(req.body.seat_limit) : existing.seat_limit,
        req.body.booking_cutoff ?? existing.booking_cutoff,
        req.body.ticket_price !== undefined ? Number(req.body.ticket_price) : existing.ticket_price,
        req.body.poster_url !== undefined ? req.body.poster_url || null : existing.poster_url,
        req.body.lineup !== undefined ? req.body.lineup || null : existing.lineup,
        req.body.schedule_note !== undefined ? req.body.schedule_note || null : existing.schedule_note,
        existing.id,
      ]
    );
    return res.json({ ok: true, data: rows[0] });
  })
);

// DELETE /api/shows/:id
router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { rows: existing } = await query('SELECT id FROM shows WHERE id = $1', [req.params.id]);
    if (existing.length === 0) throw new ApiFail(404, 'Show not found');

    const bookCount = await query('SELECT COUNT(*)::INT AS cnt FROM bookings WHERE show_id = $1', [
      req.params.id,
    ]);
    if (bookCount.rows[0].cnt > 0) {
      const { rows } = await query(
        `UPDATE shows SET show_status = 'called_off' WHERE id = $1 RETURNING *`,
        [req.params.id]
      );
      return res.json({
        ok: true,
        data: {
          mode: 'called_off',
          note: 'Show has existing bookings, so it was marked Called Off instead of deleted.',
          show: rows[0],
        },
      });
    }

    await query('DELETE FROM shows WHERE id = $1', [req.params.id]);
    return res.json({ ok: true, data: { mode: 'deleted', deleted: req.params.id } });
  })
);

// Show dates management
router.get(
  '/:id/dates',
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      'SELECT * FROM show_dates WHERE show_id = $1 ORDER BY show_day ASC, gates_open ASC',
      [req.params.id]
    );
    res.json({ ok: true, data: rows });
  })
);

router.post(
  '/:id/dates',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { show_day, gates_open, gates_close, date_capacity } = req.body;
    if (!show_day || !gates_open || !gates_close || gates_close <= gates_open) {
      throw new ApiFail(400, 'Valid show_day and gates_close > gates_open are required');
    }
    const { rows } = await query(
      `INSERT INTO show_dates (show_id, show_day, gates_open, gates_close, date_capacity)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.params.id, show_day, gates_open, gates_close, date_capacity ? Number(date_capacity) : null]
    );
    await query('UPDATE shows SET is_recurring = TRUE WHERE id = $1', [req.params.id]);
    res.status(201).json({ ok: true, data: rows[0] });
  })
);

router.delete(
  '/:id/dates/:dateId',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    await query('DELETE FROM show_dates WHERE id = $1 AND show_id = $2', [
      req.params.dateId,
      req.params.id,
    ]);
    res.json({ ok: true, data: { deleted: req.params.dateId } });
  })
);

// Lifecycle transitions
async function transitionStatus(req, res, allowedFrom, targetStatus, checkCutoff = false, allowAssignedCrew = false) {
  const { rows } = await query('SELECT * FROM shows WHERE id = $1', [req.params.id]);
  if (rows.length === 0) throw new ApiFail(404, 'Show not found');
  const show = rows[0];

  if (req.member.role === 'crew') {
    if (!allowAssignedCrew) throw new ApiFail(403, 'Only Control Room can perform this transition');
    const assigned = await isCrewAssigned(show.id, req.member.id);
    if (!assigned) throw new ApiFail(403, 'You are not assigned to this show');
  }

  if (!allowedFrom.includes(show.show_status)) {
    throw new ApiFail(400, `Cannot move from "${show.show_status}" to "${targetStatus}"`);
  }
  if (checkCutoff && new Date() > new Date(show.booking_cutoff)) {
    throw new ApiFail(400, 'Booking cutoff has already passed');
  }

  const updated = await query('UPDATE shows SET show_status = $1 WHERE id = $2 RETURNING *', [
    targetStatus,
    show.id,
  ]);
  res.json({ ok: true, data: updated.rows[0] });
}

router.put('/:id/go-live', requireAuth, requireRole('admin'), wrapAsync((req, res) => transitionStatus(req, res, ['idea'], 'live')));
router.put('/:id/open-booking', requireAuth, requireRole('admin'), wrapAsync((req, res) => transitionStatus(req, res, ['live', 'booking_closed'], 'booking_open', true)));
router.put('/:id/close-booking', requireAuth, requireRole('admin'), wrapAsync((req, res) => transitionStatus(req, res, ['booking_open'], 'booking_closed')));
router.put('/:id/start', requireAuth, requireRole('admin', 'crew'), wrapAsync((req, res) => transitionStatus(req, res, ['live', 'booking_open', 'booking_closed'], 'happening', false, true)));
router.put('/:id/wrap', requireAuth, requireRole('admin', 'crew'), wrapAsync((req, res) => transitionStatus(req, res, ['happening'], 'wrapped', false, true)));
router.put('/:id/call-off', requireAuth, requireRole('admin'), wrapAsync((req, res) => transitionStatus(req, res, ['idea', 'live', 'booking_open', 'booking_closed'], 'called_off')));

// Crew assignment
router.get(
  '/:id/crew',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { rows } = await query(
      `SELECT m.id, m.display_name, m.email, m.stream, sc.picked_at
       FROM show_crew sc
       INNER JOIN members m ON m.id = sc.crew_id
       WHERE sc.show_id = $1
       ORDER BY m.display_name ASC`,
      [req.params.id]
    );
    res.json({ ok: true, data: rows });
  })
);

router.post(
  '/:id/crew',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    const { crew_id } = req.body;
    if (!crew_id) throw new ApiFail(400, 'crew_id is required');
    const memberCheck = await query('SELECT id, role FROM members WHERE id = $1', [crew_id]);
    if (memberCheck.rows.length === 0 || memberCheck.rows[0].role !== 'crew') {
      throw new ApiFail(400, 'Selected member must be a Crew Lead');
    }
    await query(
      `INSERT INTO show_crew (show_id, crew_id, picked_by)
       VALUES ($1, $2, $3) ON CONFLICT (show_id, crew_id) DO NOTHING`,
      [req.params.id, crew_id, req.member.id]
    );
    res.status(201).json({ ok: true, data: { show_id: req.params.id, crew_id } });
  })
);

router.delete(
  '/:id/crew/:crewId',
  requireAuth,
  requireRole('admin'),
  wrapAsync(async (req, res) => {
    await query('DELETE FROM show_crew WHERE show_id = $1 AND crew_id = $2', [
      req.params.id,
      req.params.crewId,
    ]);
    res.json({ ok: true, data: { removed: req.params.crewId } });
  })
);

module.exports = router;
