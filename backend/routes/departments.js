const express = require('express');
const Department = require('../models/Department');
const { authenticate, authorize } = require('../middleware/auth');
const { logActivity } = require('../utils/helpers');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { isActive: true };
    const departments = await Department.find(filter).sort({ name: 1 });
    res.json({ success: true, departments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch departments' });
  }
});

router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Department name is required' });
    }

    const existing = await Department.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Department already exists' });
    }

    const department = await Department.create({
      name: name.trim(),
      description: description || '',
    });

    await logActivity({
      actor: req.user._id,
      action: 'DEPARTMENT_CREATED',
      entityType: 'department',
      entityId: department._id,
      details: `Department "${department.name}" created`,
    });

    res.status(201).json({ success: true, message: 'Department created', department });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to create department' });
  }
});

router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, description, isActive } = req.body;
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    if (name) department.name = name.trim();
    if (description !== undefined) department.description = description;
    if (typeof isActive === 'boolean') department.isActive = isActive;

    await department.save();

    await logActivity({
      actor: req.user._id,
      action: 'DEPARTMENT_UPDATED',
      entityType: 'department',
      entityId: department._id,
      details: `Department "${department.name}" updated`,
    });

    res.json({ success: true, message: 'Department updated', department });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update department' });
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const department = await Department.findByIdAndDelete(req.params.id);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    await logActivity({
      actor: req.user._id,
      action: 'DEPARTMENT_DELETED',
      entityType: 'department',
      entityId: department._id,
      details: `Department "${department.name}" deleted`,
    });

    res.json({ success: true, message: 'Department deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete department' });
  }
});

module.exports = router;
