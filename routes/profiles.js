const express = require('express');
const router = express.Router();

const {
  analyzeProfile,
  listProfiles,
  getProfile,
  deleteProfile
} = require('../controllers/profileController');

// Order matters: specific routes before parameterized ones
router.post('/analyze', analyzeProfile);
router.get('/', listProfiles);
router.get('/:username', getProfile);
router.delete('/:username', deleteProfile);

module.exports = router;
