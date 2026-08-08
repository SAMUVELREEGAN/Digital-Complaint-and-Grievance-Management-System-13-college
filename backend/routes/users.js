const express = require('express');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const { logActivity } = require('../utils/helpers');

const router = express.Router();

router.get('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { role, search, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter)
        .populate('department', 'name')
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      users: users.map((u) => u.toSafeObject()),
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

router.get('/staff', authenticate, authorize('admin'), async (req, res) => {
  try {
    const staff = await User.find({ role: 'staff' })
      .populate('department', 'name')
      .select('-password')
      .sort({ name: 1 });

    res.json({
      success: true,
      staff: staff.map((u) => u.toSafeObject()),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch staff' });
  }
});

router.get('/admins', authenticate, authorize('admin'), async (req, res) => {
  try {
    const admins = await User.find({ role: 'admin' })
      .select('-password')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      admins: admins.map((u) => u.toSafeObject()),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch admins' });
  }
});

router.post('/admins', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone || '',
      role: 'admin',
    });

    await logActivity({
      actor: req.user._id,
      action: 'ADMIN_CREATED',
      entityType: 'admin',
      entityId: admin._id,
      details: `Admin ${admin.name} (${admin.email}) was created by ${req.user.name}`,
    });

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      admin: admin.toSafeObject(),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to create admin' });
  }
});

router.post('/staff', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, email, password, phone, department } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const staff = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone || '',
      role: 'staff',
      department: department || null,
    });

    await logActivity({
      actor: req.user._id,
      action: 'STAFF_CREATED',
      entityType: 'user',
      entityId: staff._id,
      details: `Staff ${staff.name} was created by ${req.user.name}`,
    });

    const populated = await User.findById(staff._id).populate('department', 'name');
    res.status(201).json({
      success: true,
      message: 'Staff member created successfully',
      staff: populated.toSafeObject(),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Failed to create staff' });
  }
});

router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { name, phone, department, isActive, role, studentId } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone;
    if (department !== undefined) user.department = department || null;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (role && ['user', 'staff', 'admin'].includes(role)) user.role = role;
    if (studentId !== undefined) user.studentId = studentId;

    await user.save();
    await user.populate('department', 'name');

    await logActivity({
      actor: req.user._id,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: user._id,
      details: `User ${user.name} was updated by ${req.user.name}`,
    });

    res.json({
      success: true,
      message: 'User updated successfully',
      user: user.toSafeObject(),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update user' });
  }
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await User.findByIdAndDelete(req.params.id);

    await logActivity({
      actor: req.user._id,
      action: 'USER_DELETED',
      entityType: 'user',
      entityId: user._id,
      details: `User ${user.name} (${user.email}) was deleted by ${req.user.name}`,
    });

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

module.exports = router;
