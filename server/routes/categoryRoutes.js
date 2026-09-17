const express = require('express');
const router = express.Router();
const { getCategories, addCategory, deleteCategory } = require('../controllers/categoryController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getCategories);
router.post('/', addCategory);
router.delete('/:id', deleteCategory);

module.exports = router;
