const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { BRAND_NAME } = require('./config/brand');
const errorCatcher = require('./guards/errorCatcher');
const requireAuth = require('./guards/requireAuth');
const requireRole = require('./guards/requireRole');
const wrapAsync = require('./helpers/wrapAsync');
const { checkoutRules } = require('./checks/checkoutCheck');
const { executeCheckoutTransaction } = require('./domain/checkoutTransaction');

const authModule = require('./modules/authModule');
const memberModule = require('./modules/memberModule');
const organizerModule = require('./modules/organizerModule');
const venueModule = require('./modules/venueModule');
const tagModule = require('./modules/tagModule');
const showModule = require('./modules/showModule');
const ticketModule = require('./modules/ticketModule');
const promoModule = require('./modules/promoModule');
const orderModule = require('./modules/orderModule');
const bookingModule = require('./modules/bookingModule');
const checkinModule = require('./modules/checkinModule');
const insightModule = require('./modules/insightModule');
const alertModule = require('./modules/alertModule');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5174',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, data: { service: BRAND_NAME, status: 'up' } });
});

// Atomic checkout endpoint
app.post(
  '/api/checkout',
  requireAuth,
  requireRole('guest'),
  checkoutRules,
  wrapAsync(async (req, res) => {
    const result = await executeCheckoutTransaction(req.member.id, req.body);
    res.status(result.status === 'waitlisted' ? 200 : 201).json({
      ok: true,
      data: result,
    });
  })
);

// Waitlist convenience aliases
app.post('/api/waitlist', (req, res, next) => {
  req.url = '/waitlist';
  return bookingModule(req, res, next);
});
app.get('/api/waitlist/mine', (req, res, next) => {
  req.url = '/waitlist/mine';
  return bookingModule(req, res, next);
});

app.use('/api/auth', authModule);
app.use('/api/members', memberModule);
app.use('/api/organizers', organizerModule);
app.use('/api/venues', venueModule);
app.use('/api/tags', tagModule);
app.use('/api/shows', showModule);
app.use('/api', ticketModule);
app.use('/api/promos', promoModule);
app.use('/api/orders', orderModule);
app.use('/api/bookings', bookingModule);
app.use('/api/checkin', checkinModule);
app.use('/api/insights', insightModule);
app.use('/api/alerts', alertModule);

app.use((req, res) => {
  res.status(404).json({ ok: false, error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use(errorCatcher);

module.exports = app;
