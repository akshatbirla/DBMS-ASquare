# Festora — User Flowbook

1. **Public Discovery & Multi-Tier Checkout:** `/` or `/explore` → `/show/:id` → select ticket tiers (free/paid/tiered/donation) + add-ons → apply promo (`FEST10`, `VIPACCESS`) → `Get Passes` → if signed out, `/signin?next=/show/:id` → `/checkout/:showId` → answer registration questions + opt-in → `POST /api/checkout` (`FOR UPDATE` transaction) → `pass_code` sheet → `/my/passes` & `/my/orders`.
2. **Sold-Out & Waitlist:** Sold-out show → `Join Waitlist` (`POST /api/waitlist`) → admin/guest cancels a booking → oldest waiting entry promoted to `offered` + alert created.
3. **Hidden Ticket Unlock:** Enter `VIPACCESS` on Neon Nights Live → `POST /api/promos/validate` unlocks hidden `Backstage Secret` tier.
4. **Show Wizard & Lifecycle:** `/control/shows/new` (3 steps: Basics, Place & Dates, Tickets & Crew) → Save as `idea` → `Go Live` → `Open Booking` → `Close Booking` → `Start` → `Wrap`.
5. **Duplicate Show:** `/control/shows` → `Duplicate` → `POST /api/shows/:id/duplicate` creates Idea copy with dates shifted +7 days and tickets/addons/questions copied.
6. **Orders & Refunds:** `/control/orders` → `Mark Paid` or `Refund` (partial keeps booking; full cancels bookings, frees seats, and offers waitlist).
7. **Manual Attendee & Scanner Check-in:** `/control/bookings` or `/crew/guests` → `Add Attendee` (`POST /api/bookings/manual`); `/control/checkin` or `/crew/checkin` → scan/enter `pass_code` (`POST /api/checkin/by-code`) with duplicate-scan guard.
8. **Role Enforcement:** Guest/Crew visiting `/control/*` → `/denied` (API returns `403`).
9. **Password Reset:** `/forgot` → demo token shown → `/reset?token=...` → `POST /api/auth/reset` → `/signin`.
