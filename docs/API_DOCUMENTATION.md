# Festora — REST API Documentation

Base URL: `http://localhost:5001/api`
Envelope: `{ "ok": true, "data": ... }` (paginated lists include `"pageInfo": { "page", "limit", "total", "totalPages" }`) | Error: `{ "ok": false, "error": "..." }`

- **Auth (`/api/auth`):** `POST /join` (forces `guest`), `POST /signin`, `POST /signout`, `POST /forgot`, `POST /reset`, `GET /whoami`
- **Members (`/api/members`):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PUT /:id/toggle`, `DELETE /:id`
- **Organizers (`/api/organizers`):** `GET /:slug` (public), `GET /mine`, `PUT /mine` (admin/crew)
- **Venues (`/api/venues`):** `GET /` (public), `POST /`, `PUT /:id`, `DELETE /:id` (admin)
- **Tags (`/api/tags`):** `GET /` (public), `POST /`, `PUT /:id`, `DELETE /:id` (admin)
- **Shows (`/api/shows`):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /:id/duplicate`, `GET/POST /:id/dates`, `DELETE /:id/dates/:dateId`, `PUT /:id/(go-live|open-booking|close-booking|start|wrap|call-off)`, `GET/POST /:id/crew`, `DELETE /:id/crew/:crewId`
- **Tickets, Add-ons & Questions:** `GET/POST /api/shows/:id/tickets`, `PUT/DELETE /api/tickets/:id`, `GET/POST /api/shows/:id/addons`, `PUT/DELETE /api/addons/:id`, `GET/POST /api/shows/:id/questions`, `PUT/DELETE /api/questions/:id`
- **Promos (`/api/promos`):** `GET/POST /`, `PUT/DELETE /:id` (admin), `POST /validate` (public/guest)
- **Checkout & Orders:** `POST /api/checkout` (guest atomic transaction), `GET /api/orders/mine`, `GET /api/orders` (admin), `GET /api/orders/:id`, `PUT /api/orders/:id/mark-paid` (admin), `PUT /api/orders/:id/refund` (admin)
- **Bookings & Waitlist (`/api/bookings`):** `GET /mine`, `GET /` (admin), `GET /show/:showId`, `POST /manual` (admin/crew), `PUT /:id/cancel`, `POST /api/waitlist`, `GET /api/waitlist/mine`
- **Check-in (`/api/checkin`):** `GET /show/:showId`, `POST /` (upsert), `PUT /:id`, `POST /by-code` (scanner code check-in)
- **Insights (`/api/insights`):** `GET /public-stats`, `GET /crew-overview`, `GET /overview`, `GET /show-numbers`, `GET /ticket-sales`, `GET /promo-usage`, `GET /checkin`, `GET /monthly-bookings`, `GET /top-shows`, `GET /tag-wise`, `GET /export/(shows|bookings|orders|attendees).csv`
- **Alerts (`/api/alerts`):** `GET /mine`, `PUT /:id/seen`, `PUT /seen-all`
