const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Complaint = require('../models/Complaint');
const { authenticate, requireResident, requireAdmin } = require('../middleware/auth');

// Multer Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// @route   POST /api/complaints
// @desc    Raise a new complaint (Resident only)
// @access  Private/Resident
router.post('/', authenticate, requireResident, upload.single('photo'), async (req, res) => {
  const { category, description } = req.body;

  if (!category || !description) {
    return res.status(400).json({ message: 'Category and description are required' });
  }

  try {
    let photoUrl = '';
    if (req.file) {
      // Store the relative URL path to be retrieved statically
      photoUrl = `/uploads/${req.file.filename}`;
    }

    const complaint = new Complaint({
      resident: req.user._id,
      category,
      description,
      photoUrl,
      status: 'Open',
      priority: 'Medium',
    });

    // Create the first history entry
    complaint.history.push({
      status: 'Open',
      note: 'Complaint registered successfully.',
      changedBy: req.user._id,
      changedAt: new Date(),
    });

    await complaint.save();

    res.status(201).json(complaint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/complaints/mine
// @desc    Get logged-in resident's complaints (Resident only)
// @access  Private/Resident
router.get('/mine', authenticate, requireResident, async (req, res) => {
  try {
    const complaints = await Complaint.find({ resident: req.user._id })
      .populate('resident', 'name flatNumber email')
      .populate('history.changedBy', 'name role')
      .sort({ createdAt: -1 });

    res.json(complaints);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/complaints
// @desc    Get all complaints with filters (Admin only)
// @access  Private/Admin
router.get('/', authenticate, requireAdmin, async (req, res) => {
  const { category, status, from, to } = req.query;
  const filter = {};

  if (category) {
    filter.category = category;
  }
  if (status) {
    filter.status = status;
  }

  // Date range filter
  if (from || to) {
    filter.createdAt = {};
    if (from) {
      filter.createdAt.$gte = new Date(from);
    }
    if (to) {
      // End date should cover the entire day
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = toDate;
    }
  }

  try {
    let complaints = await Complaint.find(filter)
      .populate('resident', 'name flatNumber email')
      .populate('history.changedBy', 'name role');

    // Convert to JSON objects to evaluate virtual properties and perform sorting
    let complaintsJSON = complaints.map(c => c.toJSON());

    // Sort overdue complaints to the top, then by createdAt descending
    complaintsJSON.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    res.json(complaintsJSON);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/complaints/:id/status
// @desc    Update complaint status and record history (Admin only)
// @access  Private/Admin
router.patch('/:id/status', authenticate, requireAdmin, async (req, res) => {
  const { status, note } = req.body;

  if (!status || !['Open', 'In Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value' });
  }

  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    complaint.status = status;
    
    // Add to history
    complaint.history.push({
      status,
      note: note || '',
      changedBy: req.user._id,
      changedAt: new Date(),
    });

    await complaint.save();

    const updatedComplaint = await Complaint.findById(complaint._id)
      .populate('resident', 'name flatNumber email')
      .populate('history.changedBy', 'name role');

    res.json(updatedComplaint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/complaints/:id/priority
// @desc    Update complaint priority (Admin only)
// @access  Private/Admin
router.patch('/:id/priority', authenticate, requireAdmin, async (req, res) => {
  const { priority } = req.body;

  if (!priority || !['Low', 'Medium', 'High'].includes(priority)) {
    return res.status(400).json({ message: 'Invalid priority value' });
  }

  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    complaint.priority = priority;
    await complaint.save();

    const updatedComplaint = await Complaint.findById(complaint._id)
      .populate('resident', 'name flatNumber email')
      .populate('history.changedBy', 'name role');

    res.json(updatedComplaint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
