const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const { authenticate, requireAdmin } = require('../middleware/auth');

// @route   GET /api/dashboard
// @desc    Get dashboard metrics (Admin only)
// @access  Private/Admin
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const total = await Complaint.countDocuments();
    const open = await Complaint.countDocuments({ status: 'Open' });
    const inProgress = await Complaint.countDocuments({ status: 'In Progress' });
    const resolved = await Complaint.countDocuments({ status: 'Resolved' });

    // Category breakdown
    const categories = ['Plumbing', 'Electrical', 'Security', 'Cleanliness', 'Parking', 'Lift', 'Other'];
    const categoryCounts = {};
    for (const cat of categories) {
      categoryCounts[cat] = await Complaint.countDocuments({ category: cat });
    }

    // Overdue complaints calculation
    const thresholdDays = parseInt(process.env.OVERDUE_THRESHOLD_DAYS, 10) || 5;
    const cutoffDate = new Date(Date.now() - thresholdDays * 24 * 60 * 60 * 1000);
    const overdue = await Complaint.countDocuments({
      status: { $ne: 'Resolved' },
      createdAt: { $lt: cutoffDate },
    });

    res.json({
      metrics: {
        total,
        status: {
          open,
          inProgress,
          resolved,
        },
        overdue,
      },
      categoryCounts,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
