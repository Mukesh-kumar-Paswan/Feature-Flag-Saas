const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { verifyApiKey } = require('../middleware/authMiddleware');

router.get('/flags', verifyApiKey, clientController.getFlags);

module.exports = router;
