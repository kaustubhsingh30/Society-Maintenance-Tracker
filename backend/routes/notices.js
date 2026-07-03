const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const Notice = require('../models/Notice');
const User = require('../models/User');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Helper to log emails to console
const logEmailConsole = (emails, notice) => {
  console.log(`\n==================================================`);
  console.log(`[EMAIL FALLBACK LOGGER] Sending notice email...`);
  console.log(`To: ${emails.join(', ')}`);
  console.log(`Subject: IMPORTANT NOTICE: ${notice.title}`);
  console.log(`Content:\n${notice.content}`);
  console.log(`==================================================\n`);
};

// Helper to email residents
const emailResidents = async (notice) => {
  try {
    const residents = await User.find({ role: 'resident' });
    const emails = residents.map((r) => r.email);
    
    if (emails.length === 0) {
      console.log('No residents registered to email.');
      return;
    }

    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    const hasSmtpConfig = SMTP_HOST && SMTP_USER && SMTP_PASS;

    if (hasSmtpConfig) {
      const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: parseInt(SMTP_PORT, 10) || 587,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      });

      const mailOptions = {
        from: '"Society Maintenance Team" <noreply@society.com>',
        to: emails.join(', '),
        subject: `🚨 IMPORTANT NOTICE: ${notice.title}`,
        text: `Hello Resident,\n\nAn important notice has been posted on the board:\n\n${notice.title}\n\n${notice.content}\n\nSincerely,\nSociety Admin`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
            <h2 style="color: #d9534f;">🚨 Important Notice</h2>
            <h3>${notice.title}</h3>
            <p>${notice.content}</p>
            <br/>
            <p>Sincerely,</p>
            <p><strong>Society Administration</strong></p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      console.log('Emails successfully sent to residents via SMTP.');
    } else {
      // Fallback
      logEmailConsole(emails, notice);
    }
  } catch (error) {
    console.error('Failed to process notice email:', error.message);
  }
};

// @route   GET /api/notices
// @desc    Get all notices (Residents read-only, admins write/read)
// @access  Private
router.get('/', authenticate, async (req, res) => {
  try {
    // Sort by isImportant descending (true first), then by createdAt descending (newest first)
    const notices = await Notice.find()
      .populate('author', 'name role')
      .sort({ isImportant: -1, createdAt: -1 });

    res.json(notices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/notices
// @desc    Create a new notice and notify residents if important (Admin only)
// @access  Private/Admin
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { title, content, isImportant } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }

  try {
    const notice = new Notice({
      title,
      content,
      isImportant: isImportant || false,
      author: req.user._id,
    });

    await notice.save();

    const populatedNotice = await Notice.findById(notice._id).populate('author', 'name role');

    if (notice.isImportant) {
      // Asynchronously trigger emails/logging so it does not block the API response
      emailResidents(populatedNotice);
    }

    res.status(201).json(populatedNotice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
