const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const APIFeatures = require('../utils/apiFeatures');
const cache = require('../utils/simpleCache');
const { buildProductSearchFilter } = require('../utils/productSearch');
const { invalidateCatalogueCache, CATALOGUE_TOTAL_KEY } = require('../utils/catalogueCache');
const { sanitizeSeoFields } = require('../utils/seoText');
const { escapeRegex } = require('../utils/safeRegex');
const slugify = require('../utils/slugify');
const ApiError = require('../services/ApiError');
const { cloudinary, isCloudinaryConfigured, uploadBufferToCloudinary } = require('../config/cloudinary');

const ALLOWED_CONDITIONS = new Set(['new', 'used_like_new', 'used_good', 'used_fair', 'refurbished']);
const ALLOWED_EMISSION_STANDARDS = new Set(['BS4', 'BS6', '']);

const PUBLIC_FILTER_KEYS = [
  'category',
  'brand',
  'carModel',
  'condition',
  'emissionStandard',
  'featured',
  'sku',
];

const PUBLIC_MULTI_FILTER_KEYS = ['category', 'brand', 'emissionStandard'];

const PUBLIC_FIELD_KEYS = [
  '_id',
  'name',
  'nameHi',
  'slug',
  'sku',
  'short',
  'description',
  'benefits',
  'ingredients',
  'usage',
  'badge',
  'brand',
  'category',
  'carBrand',
  'carModel',
  'compatibleYears',
  'partNumber',
  'condition',
  'emissionStandard',
  'price',
  'mrp',
  'discount',
  'stock',
  'image',
  'gallery',
  'images',
  'featured',
  'isActive',
  'rating',
  'numReviews',
  'seoTitle',
  'seoDescription',
  'specifications',
  'createdAt',
  'updatedAt',
];

const CATALOGUE_TOTAL_TTL_MS = 30 * 1000;
const BASE_CATALOGUE_FILTER = { isActive: true };

/**
 * Resolves `?category=` values that may be either a Mongo ObjectId or a Category slug.
 */
const resolveCategoryQuery = async (rawCategory) => {
  if (!rawCategory || rawCategory === 'all') return undefined;

  const resolveOne = async (val) => {
    const str = String(val).trim();
    if (!str || str === 'all') return null;
    if (mongoose.isValidObjectId(str)) return str;
    const cat = await Category.findOne({ slug: str, isActive: true })
      .select('_id')
      .lean();
    return cat ? String(cat._id) : '000000000000000000000000';
  };

  if (Array.isArray(rawCategory)) {
    const resolved = await Promise.all(rawCategory.map(resolveOne));
    return resolved.filter(Boolean);
  }
  return resolveOne(rawCategory);
};

exports.getProducts = async (req, res, next) => {
  try {
    const queryCopy = { ...req.query };
    if (queryCopy.category !== undefined) {
      const resolvedCategory = await resolveCategoryQuery(queryCopy.category);
      if (resolvedCategory) {
        queryCopy.category = resolvedCategory;
      } else {
        delete queryCopy.category;
      }
    }

    const baseQuery = Product.find({ ...BASE_CATALOGUE_FILTER }).populate(
      'category',
      'name slug'
    );
    const features = new APIFeatures(baseQuery, queryCopy, {
      filter: PUBLIC_FILTER_KEYS,
      array: PUBLIC_MULTI_FILTER_KEYS,
      fields: PUBLIC_FIELD_KEYS,
    })
      .search()
      .filter()
      .sort()
      .limitFields()
      .paginate()
      .lean();

    const dbFilter = features.dbFilter || {};
    const searchFilter = features.searchFilter || {};
    const totalFilter = { ...BASE_CATALOGUE_FILTER, ...searchFilter, ...dbFilter };
    const isUnfilteredTotal =
      Object.keys(dbFilter).length === 0 && Object.keys(searchFilter).length === 0;

    const totalPromise = isUnfilteredTotal
      ? Promise.resolve().then(async () => {
          const cached = await cache.get(CATALOGUE_TOTAL_KEY);
          if (cached !== undefined) return cached;
          const counted = await Product.countDocuments(totalFilter);
          await cache.set(CATALOGUE_TOTAL_KEY, counted, CATALOGUE_TOTAL_TTL_MS);
          return counted;
        })
      : Product.countDocuments(totalFilter);

    const [products, total] = await Promise.all([features.query, totalPromise]);

    const page = features.page || Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = features.limit || Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 20));

    res.json({
      success: true,
      data: products,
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

exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const isPrivileged =
      req.user && (req.user.role === 'admin' || req.user.role === 'staff');

    if (!product.isActive && !isPrivileged) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      isActive: true,
    })
      .populate('category', 'name slug')
      .lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

const parseStringArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
      } catch {
        // fall through to delimiter split
      }
    }
    return trimmed
      .split(/[\n,]+/)
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
};

const parseBooleanField = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return defaultValue;
};

const isValidImageUrl = (rawUrl) => {
  const val = String(rawUrl || '').trim();
  if (!val) return false;
  if (val.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const parseBodyImageList = (rawImages, rawImage, rawGallery) => {
  const entries = [];
  const pushEntry = (url, publicId = '') => {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl) return;
    if (!entries.some((item) => item.url === cleanUrl)) {
      entries.push({ url: cleanUrl, publicId: String(publicId || '').trim() });
    }
  };

  let parsedImages = rawImages;
  if (typeof rawImages === 'string') {
    const trimmed = rawImages.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        parsedImages = JSON.parse(trimmed);
      } catch {
        parsedImages = trimmed.split(/[\n,]+/);
      }
    } else if (trimmed) {
      parsedImages = trimmed.split(/[\n,]+/);
    } else {
      parsedImages = [];
    }
  }

  if (Array.isArray(parsedImages)) {
    for (const item of parsedImages) {
      if (typeof item === 'string') {
        pushEntry(item);
      } else if (item && typeof item === 'object' && item.url) {
        pushEntry(item.url, item.publicId);
      }
    }
  } else if (parsedImages && typeof parsedImages === 'object' && parsedImages.url) {
    pushEntry(parsedImages.url, parsedImages.publicId);
  }

  if (rawImage) {
    pushEntry(rawImage);
  }

  for (const galleryUrl of parseStringArray(rawGallery)) {
    pushEntry(galleryUrl);
  }

  return entries;
};

const uploadFilesToCloudinary = async (files) => {
  if (!Array.isArray(files) || files.length === 0) return [];

  const settled = await Promise.allSettled(
    files.map((file) => {
      if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
        return Promise.reject(
          new ApiError(400, `Uploaded file "${file?.originalname || 'image'}" is empty.`)
        );
      }
      return uploadBufferToCloudinary(file.buffer, {
        folder: 'baali/products',
        transformation: [{ width: 800, height: 800, crop: 'limit' }],
      });
    })
  );

  const succeeded = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = settled.find((r) => r.status === 'rejected');

  if (failed) {
    if (succeeded.length > 0) {
      await destroyCloudinaryIds(succeeded.map((img) => img.publicId));
    }
    throw failed.reason;
  }

  return succeeded;
};

const destroyCloudinaryIds = async (publicIds) => {
  const validIds = (publicIds || []).filter(Boolean);
  if (validIds.length === 0 || !isCloudinaryConfigured()) return;
  await Promise.allSettled(
    validIds.map((publicId) => cloudinary.uploader.destroy(publicId))
  );
};

const resolveCategoryObjectId = async (rawCategory) => {
  if (!rawCategory) return null;
  const str = String(rawCategory).trim();
  if (!str) return null;
  if (mongoose.isValidObjectId(str)) return str;
  const bySlug = await Category.findOne({ slug: str }).select('_id').lean();
  if (bySlug) return String(bySlug._id);
  const byName = await Category.findOne({
    name: new RegExp(`^${escapeRegex(str)}$`, 'i'),
  })
    .select('_id')
    .lean();
  return byName ? String(byName._id) : null;
};

const buildUniqueSlug = async (baseName, excludeProductId = null) => {
  const base = slugify(baseName || '') || `product-${Date.now().toString(36)}`;
  const exists = async (candidate) => {
    const query = { slug: candidate };
    if (excludeProductId) query._id = { $ne: excludeProductId };
    return Product.exists(query);
  };

  if (!(await exists(base))) return base;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = `${Date.now().toString(36).slice(-4)}${attempt > 0 ? attempt : ''}`;
    const candidate = `${base}-${suffix}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${base}-${Math.random().toString(36).slice(2, 8)}`;
};

const handleProductWriteError = (error, req, res, next, contextLabel) => {
  const fileSummary = Array.isArray(req.files)
    ? req.files.map((f) => ({
        fieldname: f.fieldname,
        originalname: f.originalname,
        mimetype: f.mimetype,
        size: f.size,
      }))
    : [];

  console.error(`[${contextLabel}] error:`, error?.stack || error);
  console.error(`[${contextLabel}] req.body:`, JSON.stringify(req.body || {}));
  if (fileSummary.length > 0) {
    console.error(`[${contextLabel}] req.files:`, JSON.stringify(fileSummary));
  }

  if (error?.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  if (error?.name === 'ValidationError') {
    const messages = Object.values(error.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ') || 'Product validation failed',
    });
  }

  if (error?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${error.path || 'field'}`,
    });
  }

  if (error?.code === 11000 || error?.cause?.code === 11000) {
    const keyValue = error.keyValue || error.cause?.keyValue || {};
    const field = Object.keys(keyValue)[0] || 'field';
    const val = keyValue[field];
    return res.status(400).json({
      success: false,
      message: `Duplicate value for ${field}${val !== undefined ? `: "${val}"` : ''}. Please use a unique ${field}.`,
    });
  }

  return next(error);
};

exports.createProduct = async (req, res, next) => {
  let uploadedImages = [];
  try {
    const body = req.body || {};
    const {
      name,
      nameHi,
      slug,
      short,
      description,
      benefits,
      keyBenefits,
      ingredients,
      usage,
      badge,
      brand,
      category,
      carBrand,
      carModel,
      compatibleYears,
      partNumber,
      condition,
      emissionStandard,
      price,
      sellingPrice,
      mrp,
      stock,
      stockQuantity,
      sku,
      featured,
      isFeatured,
      isActive,
      specifications,
      image,
      gallery,
      images: bodyImagesRaw,
      seoTitle,
      seoDescription,
    } = body;

    const seoFields = sanitizeSeoFields({ seoTitle, seoDescription });

    const trimmedName = String(name || '').trim();
    const rawPrice = price !== undefined ? price : sellingPrice;
    const rawStock = stock !== undefined ? stock : stockQuantity;
    const rawBenefits = benefits !== undefined ? benefits : keyBenefits;
    const rawFeatured = featured !== undefined ? featured : isFeatured;

    if (
      !trimmedName ||
      rawPrice === undefined ||
      rawPrice === null ||
      rawPrice === '' ||
      mrp === undefined ||
      mrp === null ||
      mrp === '' ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message: 'Name, price, mrp and category are required',
      });
    }

    const resolvedCategoryId = await resolveCategoryObjectId(category);
    if (!resolvedCategoryId) {
      return res.status(400).json({
        success: false,
        message: 'Valid category is required',
      });
    }

    const numPrice = Number(rawPrice);
    const numMrp = Number(mrp);
    if (!Number.isFinite(numPrice) || !Number.isFinite(numMrp) || numPrice < 0 || numMrp < 0) {
      return res.status(400).json({
        success: false,
        message: 'Price and MRP must be valid non-negative numbers',
      });
    }
    if (numPrice > numMrp) {
      return res.status(400).json({
        success: false,
        message: 'Selling price cannot exceed MRP',
      });
    }

    const numStock =
      rawStock === undefined || rawStock === null || rawStock === '' ? 0 : Number(rawStock);
    if (!Number.isFinite(numStock) || numStock < 0) {
      return res.status(400).json({
        success: false,
        message: 'Stock must be a valid non-negative number',
      });
    }

    const resolvedCondition = condition ? String(condition).trim() : 'new';
    if (!ALLOWED_CONDITIONS.has(resolvedCondition)) {
      return res.status(400).json({
        success: false,
        message: `Invalid condition. Allowed values: ${[...ALLOWED_CONDITIONS].join(', ')}`,
      });
    }

    const resolvedEmission = emissionStandard ? String(emissionStandard).trim() : '';
    if (!ALLOWED_EMISSION_STANDARDS.has(resolvedEmission)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid emissionStandard. Allowed values: BS4, BS6, or empty',
      });
    }

    const trimmedSku = sku ? String(sku).trim() : '';
    if (trimmedSku) {
      const existingSku = await Product.exists({ sku: trimmedSku });
      if (existingSku) {
        return res.status(400).json({
          success: false,
          message: `A product with SKU "${trimmedSku}" already exists. Please use a unique SKU.`,
        });
      }
    }

    const externalImages = parseBodyImageList(bodyImagesRaw, image, gallery);
    if (image && String(image).trim() && !isValidImageUrl(image)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image URL. Must start with http:, https:, or /uploads/',
      });
    }
    for (const ext of externalImages) {
      if (!isValidImageUrl(ext.url)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid image URL in gallery. Must start with http:, https:, or /uploads/',
        });
      }
    }

    uploadedImages = await uploadFilesToCloudinary(req.files);
    const combinedImages = [...uploadedImages];
    for (const ext of externalImages) {
      if (!combinedImages.some((img) => img.url === ext.url)) {
        combinedImages.push(ext);
      }
    }

    let parsedSpecs = {};
    if (specifications) {
      try {
        const rawSpecs =
          typeof specifications === 'string'
            ? JSON.parse(specifications)
            : specifications;
        if (rawSpecs && typeof rawSpecs === 'object' && !Array.isArray(rawSpecs)) {
          for (const [k, v] of Object.entries(rawSpecs)) {
            if (v !== undefined && v !== null) {
              parsedSpecs[String(k)] = String(v);
            }
          }
        }
      } catch {
        parsedSpecs = {};
      }
    }

    const finalSku = trimmedSku || `BA-${Date.now().toString(36).toUpperCase()}`;
    const finalSlug = await buildUniqueSlug(slug || trimmedName);
    const galleryUrls = combinedImages.map((img) => img.url).filter(Boolean);
    const primaryImage = (image && String(image).trim()) || galleryUrls[0] || '';

    const product = await Product.create({
      name: trimmedName,
      nameHi: nameHi ? String(nameHi).trim() : '',
      slug: finalSlug,
      sku: finalSku,
      short: short ? String(short).trim() : '',
      description: description ? String(description) : '',
      benefits: parseStringArray(rawBenefits),
      ingredients: parseStringArray(ingredients),
      usage: usage ? String(usage) : '',
      badge: badge ? String(badge).trim() : '',
      brand: brand ? String(brand).trim() : 'Baali Ayurveda',
      category: resolvedCategoryId,
      carBrand: carBrand ? String(carBrand).trim() : '',
      carModel: carModel ? String(carModel).trim() : '',
      compatibleYears: compatibleYears ? String(compatibleYears).trim() : '',
      partNumber: partNumber ? String(partNumber).trim() : '',
      condition: resolvedCondition,
      emissionStandard: resolvedEmission,
      price: numPrice,
      mrp: numMrp,
      stock: numStock,
      image: primaryImage,
      gallery: galleryUrls,
      images: combinedImages,
      featured: parseBooleanField(rawFeatured, false),
      isActive: parseBooleanField(isActive, true),
      specifications: parsedSpecs,
      ...seoFields,
    });

    await invalidateCatalogueCache();

    res.status(201).json({
      success: true,
      message: 'Product created',
      data: product,
    });
  } catch (error) {
    if (uploadedImages.length > 0) {
      await destroyCloudinaryIds(uploadedImages.map((img) => img.publicId));
    }
    return handleProductWriteError(error, req, res, next, 'createProduct');
  }
};

const STAFF_PRODUCT_FIELDS = [
  'name',
  'nameHi',
  'short',
  'description',
  'benefits',
  'ingredients',
  'usage',
  'badge',
  'brand',
  'category',
  'carBrand',
  'carModel',
  'compatibleYears',
  'partNumber',
  'condition',
  'emissionStandard',
  'price',
  'mrp',
  'discount',
  'stock',
  'image',
  'gallery',
  'featured',
  'specifications',
  'seoTitle',
  'seoDescription',
];

const ADMIN_PRODUCT_FIELDS = [...STAFF_PRODUCT_FIELDS, 'sku', 'images', 'isActive'];

const pickAllowed = (body, allowed) => {
  const picked = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, key)) picked[key] = body[key];
  }
  return picked;
};

exports.updateProduct = async (req, res, next) => {
  let uploadedNewImages = [];
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const allowedFields =
      req.user.role === 'admin' ? ADMIN_PRODUCT_FIELDS : STAFF_PRODUCT_FIELDS;
    const updateData = pickAllowed(req.body, allowedFields);

    Object.assign(updateData, sanitizeSeoFields(updateData));

    if (updateData.category !== undefined) {
      const resolvedCat = await resolveCategoryObjectId(updateData.category);
      if (!resolvedCat) {
        return res.status(400).json({
          success: false,
          message: 'Valid category is required',
        });
      }
      updateData.category = resolvedCat;
    }

    if (updateData.benefits !== undefined) {
      updateData.benefits = parseStringArray(updateData.benefits);
    }
    if (updateData.ingredients !== undefined) {
      updateData.ingredients = parseStringArray(updateData.ingredients);
    }
    if (updateData.gallery !== undefined) {
      updateData.gallery = parseStringArray(updateData.gallery);
    }

    let baseImages = product.images || [];
    let removedPublicIds = [];
    if (req.body.existingImages !== undefined) {
      try {
        const parsedExisting =
          typeof req.body.existingImages === 'string'
            ? JSON.parse(req.body.existingImages)
            : req.body.existingImages;
        if (Array.isArray(parsedExisting)) {
          baseImages = parsedExisting
            .map((img) =>
              typeof img === 'string'
                ? { url: img.trim(), publicId: '' }
                : { url: String(img?.url || '').trim(), publicId: String(img?.publicId || '').trim() }
            )
            .filter((img) => img.url);
          const keptUrls = new Set(baseImages.map((img) => img.url));
          removedPublicIds = (product.images || [])
            .filter((img) => img?.publicId && !keptUrls.has(img.url))
            .map((img) => img.publicId);
        }
      } catch {
        // keep baseImages
      }
    }

    if (updateData.image !== undefined && String(updateData.image).trim() && !isValidImageUrl(updateData.image)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image URL. Must start with http:, https:, or /uploads/',
      });
    }
    if (Array.isArray(updateData.gallery)) {
      for (const galleryUrl of updateData.gallery) {
        if (!isValidImageUrl(galleryUrl)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid image URL in gallery. Must start with http:, https:, or /uploads/',
          });
        }
      }
    }
    if (req.body.existingImages !== undefined) {
      for (const img of baseImages) {
        if (!isValidImageUrl(img.url)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid image URL in existingImages. Must start with http:, https:, or /uploads/',
          });
        }
      }
    }
    if (updateData.images !== undefined) {
      const parsedBodyImages = parseBodyImageList(updateData.images);
      for (const img of parsedBodyImages) {
        if (!isValidImageUrl(img.url)) {
          return res.status(400).json({
            success: false,
            message: 'Invalid image URL in images. Must start with http:, https:, or /uploads/',
          });
        }
      }
      updateData.images = parsedBodyImages;
    }

    if (req.files && req.files.length > 0) {
      uploadedNewImages = await uploadFilesToCloudinary(req.files);
      updateData.images = [...baseImages, ...uploadedNewImages];
    } else if (req.body.existingImages !== undefined) {
      updateData.images = baseImages;
    } else if (
      updateData.images === undefined &&
      (updateData.gallery !== undefined || updateData.image !== undefined)
    ) {
      const parsedGallery = parseBodyImageList(
        undefined,
        updateData.image,
        updateData.gallery
      );
      updateData.images = parsedGallery;
    }

    if (updateData.images !== undefined) {
      const urls = updateData.images.map((img) => img.url).filter(Boolean);
      if (
        updateData.image === undefined ||
        req.body.existingImages !== undefined ||
        (req.files && req.files.length > 0) ||
        updateData.gallery !== undefined
      ) {
        if (updateData.image === undefined || req.body.existingImages !== undefined || (req.files && req.files.length > 0)) {
          updateData.image = urls[0] || '';
        }
        updateData.gallery = urls;
      }
    }

    if (updateData.specifications && typeof updateData.specifications === 'string') {
      try {
        updateData.specifications = JSON.parse(updateData.specifications);
      } catch {
        delete updateData.specifications;
      }
    }

    if (updateData.price !== undefined) updateData.price = Number(updateData.price);
    if (updateData.mrp !== undefined) updateData.mrp = Number(updateData.mrp);
    if (updateData.price !== undefined || updateData.mrp !== undefined) {
      const effectivePrice = updateData.price !== undefined ? updateData.price : product.price;
      const effectiveMrp = updateData.mrp !== undefined ? updateData.mrp : product.mrp;
      if (Number.isNaN(effectivePrice) || Number.isNaN(effectiveMrp) || effectivePrice < 0 || effectiveMrp < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price and MRP must be valid non-negative numbers',
        });
      }
      if (effectivePrice > effectiveMrp) {
        return res.status(400).json({
          success: false,
          message: 'Selling price cannot exceed MRP',
        });
      }
      updateData.discount =
        effectiveMrp > 0 && effectivePrice < effectiveMrp
          ? Math.round(((effectiveMrp - effectivePrice) / effectiveMrp) * 100)
          : 0;
    }
    if (updateData.stock !== undefined) updateData.stock = Math.max(0, Number(updateData.stock) || 0);
    if (updateData.featured !== undefined) {
      updateData.featured = updateData.featured === 'true' || updateData.featured === true;
    }
    if (updateData.isActive !== undefined) {
      updateData.isActive = updateData.isActive === 'true' || updateData.isActive === true;
    }
    if (updateData.name !== undefined) {
      updateData.name = String(updateData.name).trim();
    }
    if (
      updateData.name &&
      updateData.name !== product.name &&
      (!req.body.slug || !String(req.body.slug).trim())
    ) {
      updateData.slug = await buildUniqueSlug(updateData.name, product._id);
    }

    product = await Product.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    if (removedPublicIds.length > 0) {
      await destroyCloudinaryIds(removedPublicIds);
    }

    await invalidateCatalogueCache();

    res.json({
      success: true,
      message: 'Product updated',
      data: product,
    });
  } catch (error) {
    if (uploadedNewImages.length > 0) {
      await destroyCloudinaryIds(uploadedNewImages.map((img) => img.publicId));
    }
    return handleProductWriteError(error, req, res, next, 'updateProduct');
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    product.isActive = false;
    await product.save();

    await invalidateCatalogueCache();

    res.json({
      success: true,
      message: 'Product deactivated',
    });
  } catch (error) {
    next(error);
  }
};

exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const limit = Math.max(1, Math.min(20, parseInt(req.query.limit, 10) || 8));
    const cacheKey = `featured:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({
        success: true,
        data: cached,
      });
    }
    const products = await Product.find({ isActive: true, featured: true })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    await cache.set(cacheKey, products, 120000);
    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

exports.getBestDeals = async (req, res, next) => {
  try {
    const limit = Math.max(1, Math.min(20, parseInt(req.query.limit, 10) || 10));
    const cacheKey = `bestdeals:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({
        success: true,
        data: cached,
      });
    }
    const products = await Product.find({
      isActive: true,
      discount: { $gt: 0 },
    })
      .populate('category', 'name slug')
      .sort({ discount: -1 })
      .limit(limit)
      .lean();
    await cache.set(cacheKey, products, 120000);
    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

exports.searchProducts = async (req, res, next) => {
  try {
    const { q } = req.query;
    const baseQuery = Product.find({ isActive: true }).populate(
      'category',
      'name slug'
    );

    let query = baseQuery;

    if (q) {
      query = query.find(buildProductSearchFilter(String(q).trim()));
    }

    const features = new APIFeatures(query, req.query, {
      filter: PUBLIC_FILTER_KEYS,
      array: PUBLIC_MULTI_FILTER_KEYS,
      fields: PUBLIC_FIELD_KEYS,
    })
      .filter()
      .sort()
      .paginate()
      .lean();

    const products = await features.query;

    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

exports.getProductsByCategory = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const skip = (page - 1) * limit;

    const resolvedCategory = await resolveCategoryQuery(req.params.categoryId);
    const filter = {
      isActive: true,
      ...(resolvedCategory ? { category: resolvedCategory } : {}),
    };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: products,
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
