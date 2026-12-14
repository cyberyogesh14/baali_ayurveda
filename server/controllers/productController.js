const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const APIFeatures = require('../utils/apiFeatures');
const cache = require('../utils/simpleCache');
const { buildProductSearchFilter } = require('../utils/productSearch');
const { invalidateCatalogueCache, CATALOGUE_TOTAL_KEY } = require('../utils/catalogueCache');
const { sanitizeSeoFields } = require('../utils/seoText');
const slugify = require('../utils/slugify');
const ApiError = require('../services/ApiError');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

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
    const totalFilter = { ...BASE_CATALOGUE_FILTER, ...dbFilter };
    const isUnfilteredTotal = Object.keys(dbFilter).length === 0;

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
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
    } catch {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
};

const uploadFilesToCloudinary = async (files) => {
  if (!files || files.length === 0) return [];
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary is not configured on the server. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.'
    );
  }
  const uploaded = await Promise.all(
    files.map(
      (file) =>
        new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'baali/products',
              transformation: [{ width: 800, height: 800, crop: 'limit' }],
            },
            (error, result) => {
              if (error) return reject(error);
              resolve(result);
            }
          );
          stream.end(file.buffer);
        })
    )
  );
  return uploaded.map((result) => ({
    url: result.secure_url,
    publicId: result.public_id,
  }));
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
  if (mongoose.isValidObjectId(str)) return str;
  const cat = await Category.findOne({ slug: str }).select('_id').lean();
  return cat ? String(cat._id) : null;
};

const buildUniqueSlug = async (baseName, excludeProductId = null) => {
  const base = slugify(baseName || '') || `product-${Date.now().toString(36)}`;
  const query = { slug: base };
  if (excludeProductId) query._id = { $ne: excludeProductId };
  const existing = await Product.findOne(query).select('_id').lean();
  if (!existing) return base;
  return `${base}-${Date.now().toString(36).slice(-4)}`;
};

exports.createProduct = async (req, res, next) => {
  try {
    const {
      name,
      nameHi,
      slug,
      short,
      description,
      benefits,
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
      mrp,
      stock,
      sku,
      featured,
      isActive,
      specifications,
      image,
      gallery,
      seoTitle,
      seoDescription,
    } = req.body;

    const seoFields = sanitizeSeoFields({ seoTitle, seoDescription });

    if (!name || price === undefined || mrp === undefined || !category) {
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

    const numPrice = Number(price);
    const numMrp = Number(mrp);
    if (Number.isNaN(numPrice) || Number.isNaN(numMrp) || numPrice < 0 || numMrp < 0) {
      return res.status(400).json({
        success: false,
        message: 'Price and MRP must be valid non-negative numbers',
      });
    }

    const images = await uploadFilesToCloudinary(req.files);
    if (images.length === 0 && image) {
      images.push({ url: String(image).trim(), publicId: '' });
    }

    let parsedSpecs = {};
    if (specifications) {
      try {
        parsedSpecs =
          typeof specifications === 'string'
            ? JSON.parse(specifications)
            : specifications;
      } catch {
        parsedSpecs = {};
      }
    }

    const finalSku = (sku && String(sku).trim()) || `BA-${Date.now().toString(36).toUpperCase()}`;
    const finalSlug = await buildUniqueSlug(slug || name);
    const parsedGallery = parseStringArray(gallery);
    const primaryImage = (image && String(image).trim()) || (images[0] ? images[0].url : '');

    const product = await Product.create({
      name: String(name).trim(),
      nameHi: nameHi ? String(nameHi).trim() : '',
      slug: finalSlug,
      sku: finalSku,
      short: short || '',
      description: description || '',
      benefits: parseStringArray(benefits),
      ingredients: parseStringArray(ingredients),
      usage: usage || '',
      badge: badge || '',
      brand: brand || 'Baali Ayurveda',
      category: resolvedCategoryId,
      carBrand: carBrand || '',
      carModel: carModel || '',
      compatibleYears: compatibleYears || '',
      partNumber: partNumber || '',
      condition: condition || 'new',
      emissionStandard: emissionStandard || '',
      price: numPrice,
      mrp: numMrp,
      stock: Number(stock) || 0,
      image: primaryImage,
      gallery: parsedGallery.length ? parsedGallery : images.map((img) => img.url).filter(Boolean),
      images,
      featured: featured === 'true' || featured === true,
      isActive: isActive === undefined ? true : isActive === 'true' || isActive === true,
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
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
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
                ? { url: img, publicId: '' }
                : { url: String(img?.url || ''), publicId: String(img?.publicId || '') }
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

    if (req.files && req.files.length > 0) {
      const newImages = await uploadFilesToCloudinary(req.files);
      updateData.images = [...baseImages, ...newImages];
    } else if (req.body.existingImages !== undefined) {
      updateData.images = baseImages;
    }

    if (updateData.images !== undefined) {
      const urls = updateData.images.map((img) => img.url).filter(Boolean);
      if (updateData.image === undefined || req.body.existingImages !== undefined || (req.files && req.files.length > 0)) {
        updateData.image = urls[0] || '';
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
    if (updateData.name && updateData.name !== product.name && !req.body.slug) {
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
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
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
    const limit = Math.min(20, parseInt(req.query.limit, 10) || 8);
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

exports.getTataBS6Products = async (req, res, next) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const cacheKey = `tata_bs6:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({
        success: true,
        data: cached,
      });
    }
    const products = await Product.find({
      isActive: true,
      emissionStandard: 'BS6',
    })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    await cache.set(cacheKey, products, 180000);
    res.json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

const PRODUCT_CONDITIONS = new Set([
  'new',
  'used_like_new',
  'used_good',
  'used_fair',
  'refurbished',
]);

exports.getProductsByCondition = async (req, res, next) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const { condition } = req.params;

    const conditionFilter =
      condition === 'used'
        ? { $regex: '^used' }
        : PRODUCT_CONDITIONS.has(condition)
          ? condition
          : null;

    if (!conditionFilter) {
      return res.status(400).json({
        success: false,
        message: 'Invalid condition',
      });
    }

    const cacheKey = `condition:${condition}:${limit}`;
    const cached = await cache.get(cacheKey);
    if (cached) {
      return res.json({
        success: true,
        data: cached,
      });
    }

    const products = await Product.find({
      isActive: true,
      condition: conditionFilter,
    })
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
    const limit = Math.min(20, parseInt(req.query.limit, 10) || 10);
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
      category: resolvedCategory,
      isActive: true,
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
