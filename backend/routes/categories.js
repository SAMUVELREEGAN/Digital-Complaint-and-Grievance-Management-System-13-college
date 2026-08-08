const express = require('express');
const Category = require('../models/Category');
const { authenticate, authorize } = require('../middleware/auth');
const { logActivity } = require('../utils/helpers');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { isActive: true };
    const categories = await Category.find(filter)
      .populate('department', 'name')
      .sort({ name: 1 });
    res.json({ success: true, categories });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
});

router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, description, department } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const existing = await Category.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.create({
      name: name.trim(),
      description: description || '',
      department: department || null,
    });

    await category.populate('department', 'name');

    await logActivity({
      actor: req.user._id,
      action: 'CATEGORY_CREATED',
      entityType: 'category',
      entityId: category._id,
      details: `Category "${category.name}" created`,
    });

    res.status(201).json({ success: true, message: 'Category created', category });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to create category' });
  }
});

router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, description, department, isActive } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name) category.name = name.trim();
    if (description !== undefined) category.description = description;
    if (department !== undefined) category.department = department || null;
    if (typeof isActive === 'boolean') category.isActive = isActive;

    await category.save();
    await category.populate('department', 'name');

    await logActivity({
      actor: req.user._id,
      action: 'CATEGORY_UPDATED',
      entityType: 'category',
      entityId: category._id,
      details: `Category "${category.name}" updated`,
    });

    res.json({ success: true, message: 'Category updated', category });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update category' });
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    await logActivity({
      actor: req.user._id,
      action: 'CATEGORY_DELETED',
      entityType: 'category',
      entityId: category._id,
      details: `Category "${category.name}" deleted`,
    });

    res.json({ success: true, message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete category' });
  }
});

module.exports = router;
