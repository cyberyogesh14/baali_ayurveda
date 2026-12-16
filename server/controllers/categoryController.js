const Category = require('../models/Category');
const { escapeRegex } = require('../utils/safeRegex');
const { sanitizeSeoFields } = require('../utils/seoText');
const cache = require('../utils/simpleCache');
const { CATEGORIES_KEY } = require('../utils/catalogueCache');

const { uploadBufferToCloudinary } = require('../config/cloudinary');

const uploadCategoryImage = (fileBuffer) =>
  uploadBufferToCloudinary(fileBuffer, {
    folder: 'baali/categories',
    transformation: [{ width: 400, height: 400, crop: 'limit' }],
  });

exports.getCategories = async (req, res, next) => {
  try {
    const cached = await cache.get(CATEGORIES_KEY);
    if (cached) {
      return res.json({
        success: true,
        data: cached,
      });
    }
    const categories = await Category.find({ isActive: true })
      .sort({ name: 1 })
      .lean();
    await cache.set(CATEGORIES_KEY, categories, 120000); // 120s TTL
    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

exports.getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id).lean();

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const seoFields = sanitizeSeoFields(req.body);

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
      });
    }

    // Escaped, not a bare `new RegExp(name)`: a name containing a metacharacter such
// as `(` would otherwise throw and surface as a 500 (audit finding F-08). The
// anchors stay unescaped so this remains an exact, case-insensitive match.
const existing = await Category.findOne({
      name: new RegExp(`^${escapeRegex(String(name).trim())}$`, 'i'),
    })
      .select('_id')
      .lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Category already exists',
      });
    }

    let image = { url: '', publicId: '' };
    if (req.file) {
      image = await uploadCategoryImage(req.file.buffer);
    }

    const category = await Category.create({
      name,
      description: description || '',
      image,
      ...seoFields,
    });

    await cache.del(CATEGORIES_KEY);

    res.status(201).json({
      success: true,
      message: 'Category created',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Fields a category update may touch (audit finding F-04).
 *
 * This used to be `{ ...req.body }`, so a staff session could send `isActive` and
 * quietly unpublish a category - the catalogue then kept serving it through routes
 * that only filter by other criteria. Publishing is an explicit admin action and the
 * audit block that manages it, so neither is settable here.
 */
const CATEGORY_EDITABLE_FIELDS = [
  'name',
  'description',
  'slug',
  'seoTitle',
  'seoDescription',
];

exports.updateCategory = async (req, res, next) => {
  try {
    const updateData = {};
    for (const key of CATEGORY_EDITABLE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        updateData[key] = req.body[key];
      }
    }
    // Strip markup / clamp length from any SEO override that was submitted;
    // keys that were not submitted are absent from the result and therefore
    // left untouched on the stored document.
    Object.assign(updateData, sanitizeSeoFields(updateData));

    if (req.user.role === 'admin' && req.body.isActive !== undefined) {
      if (typeof req.body.isActive === 'boolean') {
        updateData.isActive = req.body.isActive;
      } else if (req.body.isActive === 'true') {
        updateData.isActive = true;
      } else if (req.body.isActive === 'false') {
        updateData.isActive = false;
      }
    }

    if (req.file) {
      updateData.image = await uploadCategoryImage(req.file.buffer);
    }

    const category = await Category.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    // A rename, retag or unpublish must be visible to the nav rail on the next
    // request, not after the TTL.
    await cache.del(CATEGORIES_KEY);

    res.json({
      success: true,
      message: 'Category updated',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    category.isActive = false;
    await category.save();

    await cache.del(CATEGORIES_KEY);

    res.json({
      success: true,
      message: 'Category deactivated',
    });
  } catch (error) {
    next(error);
  }
};
