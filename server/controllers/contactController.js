const sanitizeHtml = require('sanitize-html');
const ContactMessage = require('../models/ContactMessage');
const { getSettings } = require('./settingsController');
const sendEmail = require('../utils/sendEmail');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stripAllHtml = (value) =>
  sanitizeHtml(String(value || ''), { allowedTags: [], allowedAttributes: {} }).trim();

exports.submitContactMessage = async (req, res, next) => {
  try {
    const name = stripAllHtml(req.body.name);
    const email = stripAllHtml(req.body.email).toLowerCase();
    const subject = stripAllHtml(req.body.subject);
    const message = stripAllHtml(req.body.message);

    if (!name || name.length < 2 || name.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid name (2-100 characters)',
      });
    }

    if (!EMAIL_RE.test(email) || email.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      });
    }

    if (!message || message.length < 5 || message.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Message must be between 5 and 3000 characters',
      });
    }

    const doc = await ContactMessage.create({
      name,
      email,
      subject: subject.slice(0, 200),
      message,
      ip: req.ip || '',
    });

    try {
      const settings = await getSettings();
      if (settings.contactEmail) {
        await sendEmail({
          to: settings.contactEmail,
          subject: `[Baali Ayurveda Contact] ${subject || 'New Inquiry'} - ${name}`,
          html: `<p><strong>From:</strong> ${name} (${email})</p>
                 <p><strong>Subject:</strong> ${subject || '-'}</p>
                 <p><strong>Message:</strong></p>
                 <p>${message.replace(/\n/g, '<br />')}</p>`,
        });
      }
    } catch (error) {
      console.error('Contact notification email failed:', error.message);
    }

    res.status(201).json({
      success: true,
      message: 'Message received. Our team will respond within 24 hours.',
      data: {
        id: doc._id,
        createdAt: doc.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getContactMessages = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const skip = (page - 1) * limit;

    const filter = {};
    if (['new', 'read', 'replied', 'archived'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const [messages, total] = await Promise.all([
      ContactMessage.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: messages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateContactStatus = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    if (status && !['new', 'read', 'replied', 'archived'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid contact status',
      });
    }

    const updates = {};
    if (status) updates.status = status;
    if (adminNote !== undefined) updates.adminNote = stripAllHtml(adminNote).slice(0, 1000);

    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Contact message not found',
      });
    }

    res.json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
