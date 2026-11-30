const express = require('express');
const router = express.Router();
const {
  getSavings,
  createSaving,
  updateSaving,
  deleteSaving
} = require('../controllers/savingController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(getSavings)
  .post(createSaving);

router.route('/:id')
  .put(updateSaving)
  .delete(deleteSaving);

module.exports = router;
