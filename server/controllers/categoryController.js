const Category = require('../models/Category');
const { defaultCategories } = require('../utils/seedSampleData');

// @desc    Get room categories
// @route   GET /api/categories
exports.getCategories = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.json({ success: true, data: defaultCategories.map(name => ({ name })) });
    }

    let categories = await Category.find({ roomId: req.user.roomId }).sort({ name: 1 });

    if (categories.length === 0) {
      // Seed default categories
      for (const catName of defaultCategories) {
        await Category.create({ name: catName, roomId: req.user.roomId });
      }
      categories = await Category.find({ roomId: req.user.roomId }).sort({ name: 1 });
    }

    return res.json({ success: true, data: categories });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add custom category
// @route   POST /api/categories
exports.addCategory = async (req, res) => {
  try {
    const { name, icon = 'tag' } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const existing = await Category.findOne({ name: name.trim(), roomId: req.user.roomId });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.create({
      name: name.trim(),
      icon,
      roomId: req.user.roomId
    });

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('category:created', category);
    }

    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete custom category
// @route   DELETE /api/categories/:id
exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (category.roomId.toString() !== req.user.roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    await category.deleteOne();

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('category:deleted', { id: req.params.id });
    }

    return res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
