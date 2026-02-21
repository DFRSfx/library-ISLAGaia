const express = require('express');
const router = express.Router();
const { authenticateToken, requireLibrarian } = require('../../middleware/auth');

// Apply auth middleware once for all admin routes
router.use(authenticateToken, requireLibrarian);

router.use('/', require('./dashboard'));
router.use('/', require('./users'));
router.use('/', require('./loans'));
router.use('/', require('./audit'));
router.use('/', require('./reservations'));
router.use('/', require('./copies'));

module.exports = router;
