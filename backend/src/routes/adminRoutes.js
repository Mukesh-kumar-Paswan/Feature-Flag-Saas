const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

router.post('/projects', adminController.createProject);
router.get('/projects', adminController.getProjects);
router.post('/flags', adminController.createFlag);
router.get('/flags', adminController.getFlags);
router.patch('/flags/:id/toggle', adminController.toggleFlag);
router.put('/flags/:id/toggle', adminController.toggleFlag);
router.post('/flags/:id/toggle', adminController.toggleFlag);

module.exports = router;
