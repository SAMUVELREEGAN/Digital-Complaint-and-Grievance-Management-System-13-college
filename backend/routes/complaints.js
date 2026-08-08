const express = require('express');
const path = require('path');
const Complaint = require('../models/Complaint');
const Category = require('../models/Category');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createNotification, logActivity, generateReferenceNumber } = require('../utils/helpers');

const router = express.Router();

const populateComplaint = (query) =>
  query
    .populate('category', 'name')
    .populate('department', 'name')
    .populate('submittedBy', 'name email phone studentId')
    .populate('assignedTo', 'name email')
    .populate('statusHistory.updatedBy', 'name role')
    .populate('staffRemarks.addedBy', 'name role');

const idOf = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (value._id) return value._id.toString();
  return value.toString();
};

router.post('/', authenticate, authorize('user'), upload.array('attachments', 5), async (req, res) => {
  try {
    const { title, description, category, department, priority } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and category are required',
      });
    }

    const categoryDoc = await Category.findById(category).populate('department');
    if (!categoryDoc) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    const deptId = department || categoryDoc.department?._id;
    if (!deptId) {
      return res.status(400).json({ success: false, message: 'Department is required' });
    }

    const attachments = (req.files || []).map((file) => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path,
    }));

    let referenceNumber = generateReferenceNumber();
    let exists = await Complaint.findOne({ referenceNumber });
    while (exists) {
      referenceNumber = generateReferenceNumber();
      exists = await Complaint.findOne({ referenceNumber });
    }

    const complaint = await Complaint.create({
      referenceNumber,
      title: title.trim(),
      description: description.trim(),
      category,
      department: deptId,
      submittedBy: req.user._id,
      priority: priority || 'Medium',
      attachments,
      statusHistory: [
        {
          status: 'Pending',
          remark: 'Complaint submitted',
          updatedBy: req.user._id,
          updatedAt: new Date(),
        },
      ],
    });

    const staffInDept = await User.find({ role: 'staff', department: deptId, isActive: true });
    for (const staff of staffInDept) {
      await createNotification({
        user: staff._id,
        title: 'New Complaint Assigned to Department',
        message: `A new complaint (${referenceNumber}) has been submitted in your department.`,
        type: 'complaint',
        relatedComplaint: complaint._id,
      });
    }

    const admins = await User.find({ role: 'admin', isActive: true });
    for (const admin of admins) {
      await createNotification({
        user: admin._id,
        title: 'New Complaint Submitted',
        message: `${req.user.name} submitted complaint ${referenceNumber}: ${title}`,
        type: 'complaint',
        relatedComplaint: complaint._id,
      });
    }

    await logActivity({
      actor: req.user._id,
      action: 'COMPLAINT_SUBMITTED',
      entityType: 'complaint',
      entityId: complaint._id,
      details: `Complaint ${referenceNumber} submitted by ${req.user.name}`,
      metadata: { referenceNumber, title },
    });

    const populated = await populateComplaint(Complaint.findById(complaint._id));
    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      complaint: populated,
    });
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to submit complaint' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { status, department, category, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === 'user') {
      filter.submittedBy = req.user._id;
    } else if (req.user.role === 'staff') {
      filter.department = req.user.department?._id || req.user.department;
    }

    if (status) filter.status = status;
    if (department) filter.department = department;
    if (category) filter.category = category;
    if (search) {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { referenceNumber: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ],
      });
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [complaints, total] = await Promise.all([
      populateComplaint(
        Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit))
      ),
      Complaint.countDocuments(filter),
    ]);

    res.json({
      success: true,
      complaints,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)) || 1,
    });
  } catch (error) {
    console.error('List complaints error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch complaints' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const complaint = await populateComplaint(Complaint.findById(req.params.id));
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (req.user.role === 'user' && idOf(complaint.submittedBy) !== idOf(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (
      req.user.role === 'staff' &&
      idOf(complaint.department) !== idOf(req.user.department) &&
      idOf(complaint.assignedTo) !== idOf(req.user._id)
    ) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch complaint' });
  }
});

router.put('/:id/status', authenticate, authorize('staff', 'admin'), async (req, res) => {
  try {
    const { status, remark } = req.body;
    const validStatuses = ['Pending', 'In Progress', 'Under Review', 'Resolved', 'Rejected', 'Closed'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Valid status is required' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (
      req.user.role === 'staff' &&
      idOf(complaint.department) !== idOf(req.user.department)
    ) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    complaint.status = status;
    complaint.statusHistory.push({
      status,
      remark: remark || `Status updated to ${status}`,
      updatedBy: req.user._id,
      updatedAt: new Date(),
    });

    if (remark) {
      complaint.staffRemarks.push({
        remark,
        addedBy: req.user._id,
        createdAt: new Date(),
      });
    }

    if (status === 'Resolved' || status === 'Closed') {
      complaint.resolvedAt = new Date();
    }

    if (req.user.role === 'staff' && !complaint.assignedTo) {
      complaint.assignedTo = req.user._id;
    }

    await complaint.save();

    await createNotification({
      user: complaint.submittedBy,
      title: 'Complaint Status Updated',
      message: `Your complaint ${complaint.referenceNumber} is now "${status}".${remark ? ` Remark: ${remark}` : ''}`,
      type: 'status',
      relatedComplaint: complaint._id,
    });

    await logActivity({
      actor: req.user._id,
      action: 'COMPLAINT_STATUS_UPDATED',
      entityType: 'complaint',
      entityId: complaint._id,
      details: `${req.user.name} updated ${complaint.referenceNumber} to ${status}`,
      metadata: { status, remark },
    });

    const populated = await populateComplaint(Complaint.findById(complaint._id));
    res.json({ success: true, message: 'Status updated', complaint: populated });
  } catch (error) {
    console.error('Status update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
});

router.put('/:id/assign', authenticate, authorize('admin', 'staff'), async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (assignedTo) {
      const staff = await User.findById(assignedTo);
      if (!staff || staff.role !== 'staff') {
        return res.status(400).json({ success: false, message: 'Invalid staff member' });
      }
      complaint.assignedTo = assignedTo;

      await createNotification({
        user: assignedTo,
        title: 'Complaint Assigned',
        message: `Complaint ${complaint.referenceNumber} has been assigned to you.`,
        type: 'assignment',
        relatedComplaint: complaint._id,
      });
    } else {
      complaint.assignedTo = null;
    }

    if (complaint.status === 'Pending') {
      complaint.status = 'In Progress';
      complaint.statusHistory.push({
        status: 'In Progress',
        remark: 'Complaint assigned to staff',
        updatedBy: req.user._id,
        updatedAt: new Date(),
      });
    }

    await complaint.save();

    await logActivity({
      actor: req.user._id,
      action: 'COMPLAINT_ASSIGNED',
      entityType: 'complaint',
      entityId: complaint._id,
      details: `Complaint ${complaint.referenceNumber} assignment updated`,
    });

    const populated = await populateComplaint(Complaint.findById(complaint._id));
    res.json({ success: true, message: 'Complaint assigned', complaint: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to assign complaint' });
  }
});

router.put('/:id/remark', authenticate, authorize('staff', 'admin'), async (req, res) => {
  try {
    const { remark } = req.body;
    if (!remark || !remark.trim()) {
      return res.status(400).json({ success: false, message: 'Remark is required' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    complaint.staffRemarks.push({
      remark: remark.trim(),
      addedBy: req.user._id,
      createdAt: new Date(),
    });
    await complaint.save();

    await createNotification({
      user: complaint.submittedBy,
      title: 'New Remark on Your Complaint',
      message: `A remark was added to ${complaint.referenceNumber}: ${remark.trim()}`,
      type: 'status',
      relatedComplaint: complaint._id,
    });

    await logActivity({
      actor: req.user._id,
      action: 'COMPLAINT_REMARK_ADDED',
      entityType: 'complaint',
      entityId: complaint._id,
      details: `${req.user.name} added a remark to ${complaint.referenceNumber}`,
    });

    const populated = await populateComplaint(Complaint.findById(complaint._id));
    res.json({ success: true, message: 'Remark added', complaint: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add remark' });
  }
});

router.post('/:id/feedback', authenticate, authorize('user'), async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating (1-5) is required' });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (idOf(complaint.submittedBy) !== idOf(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (!['Resolved', 'Closed'].includes(complaint.status)) {
      return res.status(400).json({
        success: false,
        message: 'Feedback can only be submitted for resolved or closed complaints',
      });
    }

    complaint.feedback = {
      rating: Number(rating),
      comment: comment || '',
      submittedAt: new Date(),
    };
    await complaint.save();

    const admins = await User.find({ role: 'admin', isActive: true });
    for (const admin of admins) {
      await createNotification({
        user: admin._id,
        title: 'User Feedback Received',
        message: `${req.user.name} rated complaint ${complaint.referenceNumber}: ${rating}/5`,
        type: 'feedback',
        relatedComplaint: complaint._id,
      });
    }

    await logActivity({
      actor: req.user._id,
      action: 'FEEDBACK_SUBMITTED',
      entityType: 'complaint',
      entityId: complaint._id,
      details: `Feedback (${rating}/5) submitted for ${complaint.referenceNumber}`,
      metadata: { rating, comment },
    });

    const populated = await populateComplaint(Complaint.findById(complaint._id));
    res.json({ success: true, message: 'Feedback submitted', complaint: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to submit feedback' });
  }
});

router.get('/file/:filename', authenticate, (req, res) => {
  const filePath = path.join(__dirname, '..', 'uploads', req.params.filename);
  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).json({ success: false, message: 'File not found' });
    }
  });
});

module.exports = router;
