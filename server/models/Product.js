const mongoose = require('mongoose');
const slugify = require('../utils/slugify');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameHi: { type: String, default: '', trim: true },
    slug: { type: String, unique: true },
    sku: { type: String, unique: true, sparse: true },
    short: { type: String, default: '', trim: true },
    description: { type: String, default: '' },
    benefits: [{ type: String, trim: true }],
    ingredients: [{ type: String, trim: true }],
    usage: { type: String, default: '' },
    badge: { type: String, default: '', trim: true },
    seoTitle: { type: String, default: '', trim: true, maxlength: 200 },
    seoDescription: { type: String, default: '', trim: true, maxlength: 500 },
    brand: { type: String, default: 'Baali Ayurveda' },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    // Optional legacy/extended fields preserved for compatibility
    carBrand: { type: String, trim: true, default: '' },
    carModel: { type: String, default: '' },
    compatibleYears: { type: String, default: '' },
    partNumber: { type: String, default: '' },
    condition: {
      type: String,
      enum: ['new', 'used_like_new', 'used_good', 'used_fair', 'refurbished'],
      default: 'new',
    },
    emissionStandard: {
      type: String,
      enum: ['BS4', 'BS6', ''],
      default: '',
    },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    stock: { type: Number, required: true, default: 0, min: 0 },
    image: { type: String, default: '' },
    gallery: [{ type: String }],
    images: [
      {
        url: { type: String, default: '' },
        publicId: { type: String, default: '' },
      },
    ],
    featured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },
    specifications: { type: Map, of: String, default: {} },
  },
  { timestamps: true }
);

productSchema.index({
  name: 'text',
  nameHi: 'text',
  short: 'text',
  description: 'text',
  ingredients: 'text',
  brand: 'text',
  sku: 'text',
  partNumber: 'text',
  carModel: 'text',
  carBrand: 'text',
});
productSchema.index({ brand: 1 });
productSchema.index({ price: 1 });
productSchema.index({ featured: 1 });
productSchema.index({ emissionStandard: 1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, discount: -1 });
productSchema.index({ isActive: 1, stock: 1 });
productSchema.index({ isActive: 1, featured: 1, createdAt: -1 });
productSchema.index({ condition: 1, createdAt: -1 });
productSchema.index({ category: 1, isActive: 1, createdAt: -1 });

const fallbackSlug = () => `product-${Date.now().toString(36)}`;

productSchema.pre('save', function (next) {
  if (!this.slug || (this.isModified('name') && !this.isModified('slug'))) {
    this.slug = slugify(this.name || '') || fallbackSlug();
  }

  if (!this.image && Array.isArray(this.images) && this.images.length > 0 && this.images[0].url) {
    this.image = this.images[0].url;
  }
  if ((!Array.isArray(this.images) || this.images.length === 0) && this.image) {
    this.images = [{ url: this.image, publicId: '' }];
  }
  if ((!Array.isArray(this.gallery) || this.gallery.length === 0) && Array.isArray(this.images) && this.images.length > 0) {
    this.gallery = this.images.map((img) => img.url).filter(Boolean);
  }

  if (this.mrp > 0 && this.price < this.mrp) {
    this.discount = Math.round(((this.mrp - this.price) / this.mrp) * 100);
  } else {
    this.discount = 0;
  }
  next();
});

productSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (!update || typeof update !== 'object') return next();
  const target = update.$set || update;
  const name = target.name !== undefined ? target.name : update.name;
  const slug = target.slug !== undefined ? target.slug : update.slug;
  if (name && !slug) {
    const generated = slugify(name);
    if (generated) {
      target.slug = generated;
    }
  }
  const price = target.price !== undefined ? target.price : update.price;
  const mrp = target.mrp !== undefined ? target.mrp : update.mrp;
  if (price !== undefined && mrp !== undefined) {
    if (mrp > 0 && price < mrp) {
      target.discount = Math.round(((mrp - price) / mrp) * 100);
    } else {
      target.discount = 0;
    }
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
