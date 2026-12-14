const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    freeDeliveryThreshold: { type: Number, required: true, default: 499 },
    deliveryFee: { type: Number, required: true, default: 49 },
    gstPercentage: { type: Number, required: true, default: 0 },
    contactEmail: { type: String, required: true, default: 'support@baaliayurveda.com' },
    contactPhone: { type: String, required: true, default: '+91 82950 66245' },
    storeName: { type: String, required: true, default: 'Baali Ayurveda' },
    storeAddress: { type: String, default: 'Jind, Haryana - 126102, India' },
    gstin: { type: String, default: '' },
    invoiceFooter: { type: String, default: 'Thank you for choosing Baali Ayurveda!' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
