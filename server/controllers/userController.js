const User = require('../models/User');
const { USER_PUBLIC_FIELDS } = require('../models/User');
const { validatePassword } = require('../utils/passwordPolicy');
const { generateToken } = require('../utils/generateToken');
const { normaliseAddress, validateAddress } = require('../services/pricingService');

const ADDRESS_FIELDS = [
  'fullName',
  'phone',
  'addressLine1',
  'addressLine2',
  'city',
  'state',
  'pincode',
  'country',
];

exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select(USER_PUBLIC_FIELDS)
      .lean();
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;
    const updateData = {};

    if (name) updateData.name = name;
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail && normalizedEmail !== req.user.email) {
        return res.status(400).json({
          success: false,
          message: 'Email cannot be changed directly from profile update',
        });
      }
    }
    if (phone !== undefined) updateData.phone = phone;

    const user = await User.findByIdAndUpdate(req.user._id, updateData, {
      new: true,
      runValidators: true,
    })
      .select(USER_PUBLIC_FIELDS)
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.json({
      success: true,
      message: 'Profile updated',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current and new password are required',
      });
    }

    const newPasswordError = validatePassword(newPassword);
    if (newPasswordError) {
      return res.status(400).json({
        success: false,
        message: `New ${newPasswordError.toLowerCase()}`,
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    user.password = newPassword;
    // Audit finding F-03: changing the password must kill the sessions that were
    // authenticated with the old one.
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully',
      // Every session that used the old password is now revoked, including this
      // one. Hand the caller a fresh token so the device that made the change
      // stays signed in instead of being logged out by its own security action.
      token: generateToken(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.getAddresses = async (req, res, next) => {
  try {
    // One subdocument array, not a whole user row.
    const user = await User.findById(req.user._id).select('addresses').lean();
    res.json({
      success: true,
      data: user ? user.addresses : [],
    });
  } catch (error) {
    next(error);
  }
};

exports.addAddress = async (req, res, next) => {
  try {
    const { fullName, phone, addressLine1, addressLine2, city, state, pincode, country, isDefault } =
      req.body;

    if (!fullName || !phone || !addressLine1 || !city || !state || !pincode) {
      return res.status(400).json({
        success: false,
        message: 'All address fields are required',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (isDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses.push({
      fullName,
      phone,
      addressLine1,
      addressLine2: addressLine2 || '',
      city,
      state,
      pincode: String(pincode),
      country: country || 'India',
      isDefault: isDefault || user.addresses.length === 0,
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Address added',
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const address = user.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    const merged = {};
    for (const field of ADDRESS_FIELDS) {
      merged[field] =
        req.body[field] !== undefined ? req.body[field] : address[field];
    }
    const normalised = normaliseAddress(merged);
    try {
      validateAddress(normalised);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({
          success: false,
          message: err.message,
        });
      }
      throw err;
    }

    if (req.body.isDefault === true) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
      address.isDefault = true;
    } else if (req.body.isDefault === false) {
      address.isDefault = false;
    }

    for (const field of ADDRESS_FIELDS) {
      address[field] = normalised[field];
    }

    await user.save();

    res.json({
      success: true,
      message: 'Address updated',
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const address = user.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found',
      });
    }

    user.addresses.pull(req.params.id);
    await user.save();

    res.json({
      success: true,
      message: 'Address deleted',
      data: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};
