const express = require('express');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const Department = require('../models/Department');
const Category = require('../models/Category');
const ActivityLog = require('../models/ActivityLog');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const role = req.user.role;
    let baseFilter = {};

    if (role === 'user') {
      baseFilter = { submittedBy: req.user._id };
    } else if (role === 'staff') {
      baseFilter = { department: req.user.department };
    }

    const [
      total,
      pending,
      inProgress,
      underReview,
      resolved,
      rejected,
      closed,
    ] = await Promise.all([
      Complaint.countDocuments(baseFilter),
      Complaint.countDocuments({ ...baseFilter, status: 'Pending' }),
      Complaint.countDocuments({ ...baseFilter, status: 'In Progress' }),
      Complaint.countDocuments({ ...baseFilter, status: 'Under Review' }),
      Complaint.countDocuments({ ...baseFilter, status: 'Resolved' }),
      Complaint.countDocuments({ ...baseFilter, status: 'Rejected' }),
      Complaint.countDocuments({ ...baseFilter, status: 'Closed' }),
    ]);

    const recentComplaints = await Complaint.find(baseFilter)
      .populate('category', 'name')
      .populate('department', 'name')
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(5);

    const stats = {
      total,
      pending,
      inProgress,
      underReview,
      resolved,
      rejected,
      closed,
      open: pending + inProgress + underReview,
    };

    if (role === 'admin') {
      const [userCount, staffCount, adminCount, deptCount, categoryCount] = await Promise.all([
        User.countDocuments({ role: 'user' }),
        User.countDocuments({ role: 'staff' }),
        User.countDocuments({ role: 'admin' }),
        Department.countDocuments(),
        Category.countDocuments(),
      ]);

      stats.users = userCount;
      stats.staff = staffCount;
      stats.admins = adminCount;
      stats.departments = deptCount;
      stats.categories = categoryCount;
    }

    res.json({ success: true, stats, recentComplaints });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

router.get('/analytics', authenticate, authorize('admin'), async (req, res) => {
  try {
    const byStatus = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const byPriority = await Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    const byDepartment = await Complaint.aggregate([
      {
        $lookup: {
          from: 'departments',
          localField: 'department',
          foreignField: '_id',
          as: 'dept',
        },
      },
      { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$dept.name', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const byCategory = await Complaint.aggregate([
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$cat.name', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const monthly = await Complaint.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]);

    const avgResolution = await Complaint.aggregate([
      {
        $match: {
          resolvedAt: { $ne: null },
        },
      },
      {
        $project: {
          resolutionHours: {
            $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgHours: { $avg: '$resolutionHours' },
        },
      },
    ]);

    const feedbackStats = await Complaint.aggregate([
      { $match: { 'feedback.rating': { $exists: true, $ne: null } } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$feedback.rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({
      success: true,
      analytics: {
        byStatus,
        byPriority,
        byDepartment,
        byCategory,
        monthly,
        avgResolutionHours: avgResolution[0]?.avgHours || 0,
        feedback: feedbackStats[0] || { avgRating: 0, count: 0 },
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to load analytics' });
  }
});

router.get('/activity', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const activities = await ActivityLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json({ success: true, activities });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load activity log' });
  }
});

module.exports = router;
