const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Resolved'],
    required: true,
  },
  note: {
    type: String,
    default: '',
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  changedAt: {
    type: Date,
    default: Date.now,
  },
}, { _id: false });

const complaintSchema = new mongoose.Schema({
  resident: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  category: {
    type: String,
    enum: ['Plumbing', 'Electrical', 'Security', 'Cleanliness', 'Parking', 'Lift', 'Other'],
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  photoUrl: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Resolved'],
    default: 'Open',
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },
  history: [historySchema],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Virtual field for isOverdue
complaintSchema.virtual('isOverdue').get(function () {
  if (this.status === 'Resolved') {
    return false;
  }
  const thresholdDays = parseInt(process.env.OVERDUE_THRESHOLD_DAYS, 10) || 5;
  const thresholdMs = thresholdDays * 24 * 60 * 60 * 1000;
  return (Date.now() - this.createdAt.getTime()) > thresholdMs;
});

module.exports = mongoose.model('Complaint', complaintSchema);
