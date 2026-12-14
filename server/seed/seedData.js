const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Settings = require('../models/Settings');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/baali';

const users = [
  {
    name: 'Admin',
    email: 'admin@baaliayurveda.com',
    phone: '8295066245',
    password: process.env.SEED_ADMIN_PASSWORD || 'BaaliAdmin@2026',
    role: 'admin',
    emailVerified: true,
    isVerified: true,
    termsAccepted: true,
  },
  {
    name: 'Staff',
    email: 'staff@baaliayurveda.com',
    phone: '8295066246',
    password: process.env.SEED_STAFF_PASSWORD || 'BaaliStaff@2026',
    role: 'staff',
    emailVerified: true,
    isVerified: true,
    termsAccepted: true,
  },
  {
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    phone: '9876543210',
    password: 'Password@123',
    role: 'customer',
    emailVerified: true,
    isVerified: true,
    termsAccepted: true,
  },
  {
    name: 'Priya Patel',
    email: 'priya@example.com',
    phone: '9876543211',
    password: 'Password@123',
    role: 'customer',
    emailVerified: true,
    isVerified: true,
    termsAccepted: true,
  },
];

const categories = [
  { name: 'Oral Care', slug: 'oral-care', description: 'Traditional Ayurvedic tooth powders and oral hygiene care' },
  { name: 'Bath & Body', slug: 'bath-body', description: 'Cold-processed herbal soaps and natural body care' },
  { name: 'Hair Care', slug: 'hair-care', description: 'Sulphate-free herbal shampoos and nourishing hair oils' },
  { name: 'Skin Care', slug: 'skin-care', description: 'Ayurvedic face washes, facial oils and daily skin care' },
  { name: 'Wellness', slug: 'wellness', description: 'Organic root powders, churnas and daily immunity boosters' },
];

const IMAGE_DANTMANJAN =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_hmjscxhmjscxhmjs%20(2).png';
const IMAGE_SOAP =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_hmjscxhmjscxhmjs%20(2).png';
const IMAGE_SHAMPOO =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_hmjscxhmjscxhmjs.png';
const IMAGE_FACEWASH =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_8dmiha8dmiha8dmi.png';

const products = [
  {
    name: 'Herbal Dantmanjan',
    nameHi: 'हर्बल दंतमंजन',
    slug: 'herbal-dantmanjan',
    sku: 'BA-ORAL-001',
    categorySlug: 'oral-care',
    price: 360,
    mrp: 450,
    stock: 60,
    badge: 'Bestseller',
    featured: true,
    rating: 4.8,
    numReviews: 124,
    image: IMAGE_DANTMANJAN,
    gallery: [IMAGE_DANTMANJAN],
    short: 'नीम, लौंग, त्रिफला और प्राकृतिक जड़ी-बूटियों से बना पारंपरिक आयुर्वेदिक दंतमंजन।',
    description:
      'A traditional Ayurvedic tooth powder crafted with neem, clove, triphala and a blend of natural herbs. It gently cleans teeth, supports healthy gums and keeps your breath fresh without harsh chemicals.',
    benefits: [
      'Fights plaque and supports healthy gums',
      'Helps keep breath naturally fresh',
      'Free from artificial colours and sweeteners',
    ],
    ingredients: ['Neem', 'Clove', 'Triphala', 'Rock Salt', 'Peppermint'],
    usage: 'Take a small amount on a clean toothbrush and brush gently for 2 minutes. Use twice daily.',
  },
  {
    name: 'Organic Herbal Soap',
    nameHi: 'ऑर्गेनिक साबुन',
    slug: 'organic-herbal-soap',
    sku: 'BA-BATH-001',
    categorySlug: 'bath-body',
    price: 149,
    mrp: 199,
    stock: 120,
    badge: 'Natural',
    featured: true,
    rating: 4.6,
    numReviews: 86,
    image: IMAGE_SOAP,
    gallery: [IMAGE_SOAP],
    short: 'प्राकृतिक जड़ी-बूटियों से बना हर्बल साबुन, जो त्वचा को स्वच्छ और ताज़ा महसूस कराए।',
    description:
      'A cold-processed herbal soap made with neem, aloe vera and natural oils. It cleanses gently while keeping the skin soft, supple and hydrated.',
    benefits: [
      'Gentle daily cleansing',
      'Helps soothe irritated skin',
      'No synthetic fragrance or parabens',
    ],
    ingredients: ['Neem', 'Aloe Vera', 'Coconut Oil', 'Olive Oil', 'Glycerine'],
    usage: 'Lather with water and massage over wet skin. Rinse thoroughly. Suitable for daily use.',
  },
  {
    name: 'Herbal Shampoo',
    nameHi: 'हर्बल शैम्पू',
    slug: 'herbal-shampoo',
    sku: 'BA-HAIR-001',
    categorySlug: 'hair-care',
    price: 249,
    mrp: 320,
    stock: 75,
    badge: 'Sulphate Free',
    featured: true,
    rating: 4.7,
    numReviews: 156,
    image: IMAGE_SHAMPOO,
    gallery: [IMAGE_SHAMPOO],
    short: 'प्राकृतिक जड़ी-बूटियों से समृद्ध हर्बल शैम्पू, जो बालों को साफ, मजबूत और स्वस्थ बनाए।',
    description:
      'A sulphate-free herbal shampoo enriched with bhringraj, amla and reetha. It cleanses the scalp, reduces hair fall and leaves hair soft, shiny and strong.',
    benefits: [
      'Reduces hair fall and breakage',
      'Cleanses without stripping natural oils',
      'Adds shine and volume',
    ],
    ingredients: ['Bhringraj', 'Amla', 'Reetha', 'Shikakai', 'Aloe Vera'],
    usage: 'Apply to wet hair, massage into the scalp and rinse well. Follow with a mild conditioner.',
  },
  {
    name: 'Herbal Face Wash',
    nameHi: 'हर्बल फेस वॉश',
    slug: 'herbal-face-wash',
    sku: 'BA-SKIN-001',
    categorySlug: 'skin-care',
    price: 199,
    mrp: 260,
    stock: 90,
    badge: 'Daily Care',
    featured: true,
    rating: 4.7,
    numReviews: 198,
    image: IMAGE_FACEWASH,
    gallery: [IMAGE_FACEWASH],
    short: 'प्राकृतिक निखार और हर दिन ताजगी देने वाला आयुर्वेदिक फेस वॉश।',
    description:
      'A gentle neem and tulsi face wash that removes impurities, controls excess oil and helps keep skin clear and radiant every day.',
    benefits: [
      'Deep-cleanses without drying',
      'Helps reduce acne and blemishes',
      'Refreshes and brightens dull skin',
    ],
    ingredients: ['Neem', 'Tulsi', 'Aloe Vera', 'Tea Tree', 'Rose Water'],
    usage: 'Wet your face, apply a small amount and massage in circles. Rinse with cool water.',
  },
  {
    name: 'Ashwagandha Root Powder',
    nameHi: 'अश्वगंधा पाउडर',
    slug: 'ashwagandha-root-powder',
    sku: 'BA-WELL-001',
    categorySlug: 'wellness',
    price: 399,
    mrp: 499,
    stock: 80,
    badge: 'Immunity',
    featured: false,
    rating: 4.8,
    numReviews: 124,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYBynN_gP20iUL5hY5PChCZ4TrR2pdjw3HpG8H_jIV3XvHgsWJO7ed7M8&s=10',
    gallery: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYBynN_gP20iUL5hY5PChCZ4TrR2pdjw3HpG8H_jIV3XvHgsWJO7ed7M8&s=10'],
    short: 'Natural stress relief and immunity booster. 100% organic.',
    description:
      'Pure ashwagandha root powder traditionally used to support calm energy, restful sleep and everyday immunity. Sourced from organically grown roots and finely milled for easy use.',
    benefits: ['Helps manage stress and fatigue', 'Supports strength and stamina', '100% organic and vegan'],
    ingredients: ['Ashwagandha Root'],
    usage: 'Mix half a teaspoon with warm milk or water once daily, or as directed by your physician.',
  },
  {
    name: 'Kumkumadi Tailam',
    nameHi: 'कुमकुमादी तेल',
    slug: 'kumkumadi-tailam',
    sku: 'BA-SKIN-002',
    categorySlug: 'skin-care',
    price: 899,
    mrp: 1099,
    stock: 40,
    badge: 'Premium',
    featured: false,
    rating: 4.9,
    numReviews: 89,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjKtQpQErXDMTu2pmjR1hf1z5BlJaKBPJUs8KtbxgLWQ&s=10',
    gallery: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjKtQpQErXDMTu2pmjR1hf1z5BlJaKBPJUs8KtbxgLWQ&s=10'],
    short: 'Ayurvedic face oil for glowing and radiant skin.',
    description:
      'A luxurious Ayurvedic facial oil made with saffron and a blend of 16 herbs. It nourishes deeply, evens skin tone and gives a natural, healthy glow.',
    benefits: ['Brightens and evens skin tone', 'Deeply nourishes dry skin', 'Made with saffron and 16 herbs'],
    ingredients: ['Saffron', 'Manjistha', 'Lotus', 'Sandalwood', 'Sesame Oil'],
    usage: 'Take 2-3 drops and gently massage onto clean face at night. Use daily for best results.',
  },
  {
    name: 'Pure Bhringraj Hair Oil',
    nameHi: 'भृंगराज हेयर ऑयल',
    slug: 'bhringraj-hair-oil',
    sku: 'BA-HAIR-002',
    categorySlug: 'hair-care',
    price: 450,
    mrp: 550,
    stock: 65,
    badge: 'Hair Care',
    featured: false,
    rating: 4.6,
    numReviews: 256,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR14Xw06LIdZVcwwiNzglTH8JK6_8fhJ4SsXFgt4Cj_QQ&s=10',
    gallery: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR14Xw06LIdZVcwwiNzglTH8JK6_8fhJ4SsXFgt4Cj_QQ&s=10'],
    short: 'Controls hair fall and promotes natural hair growth.',
    description:
      'A traditional bhringraj hair oil slow-infused with amla and brahmi. Regular use nourishes the scalp, reduces hair fall and supports thicker, healthier hair.',
    benefits: ['Reduces hair fall', 'Nourishes the scalp', 'Supports natural hair growth'],
    ingredients: ['Bhringraj', 'Amla', 'Brahmi', 'Coconut Oil', 'Sesame Oil'],
    usage: 'Massage into the scalp 2-3 times a week. Leave for an hour or overnight, then wash.',
  },
  {
    name: 'Triphala Churna',
    nameHi: 'त्रिफला चूर्ण',
    slug: 'triphala-churna',
    sku: 'BA-WELL-002',
    categorySlug: 'wellness',
    price: 249,
    mrp: 320,
    stock: 95,
    badge: 'Detox',
    featured: false,
    rating: 4.5,
    numReviews: 76,
    image: 'https://www.iskconpbgifts.com/cdn/shop/files/triphala_1_20251023_001417_0000_1.png?v=1766578840&width=800',
    gallery: ['https://www.iskconpbgifts.com/cdn/shop/files/triphala_1_20251023_001417_0000_1.png?v=1766578840&width=800'],
    short: 'Traditional herbal blend for digestion and detox.',
    description:
      'A classic Ayurvedic blend of amla, haritaki and bibhitaki. Triphala supports healthy digestion, gentle detox and regular bowel movements.',
    benefits: ['Supports healthy digestion', 'Gentle natural detox', 'Rich in antioxidants'],
    ingredients: ['Amla', 'Haritaki', 'Bibhitaki'],
    usage: 'Take half a teaspoon with warm water before bed, or as advised by a practitioner.',
  },
  {
    name: 'Himalayan Shilajit Resin',
    nameHi: 'शिलाजीत रेज़िन',
    slug: 'himalayan-shilajit',
    sku: 'BA-WELL-003',
    categorySlug: 'wellness',
    price: 1299,
    mrp: 1599,
    stock: 35,
    badge: 'Vitality',
    featured: false,
    rating: 4.9,
    numReviews: 412,
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDm8C4fu-CRS_Jy4ewltxd2mGrXtzuDWRtfHwSMnbLaaYsMjCIC-0ekq6-&s=10',
    gallery: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDm8C4fu-CRS_Jy4ewltxd2mGrXtzuDWRtfHwSMnbLaaYsMjCIC-0ekq6-&s=10'],
    short: 'Pure and potent natural stamina and energy booster.',
    description:
      'Pure Himalayan shilajit resin, rich in fulvic acid and trace minerals. Traditionally used to support energy, stamina and overall vitality.',
    benefits: ['Supports stamina and energy', 'Rich in fulvic acid and minerals', 'Sourced from the Himalayas'],
    ingredients: ['Purified Shilajit Resin'],
    usage: 'Dissolve a pea-sized amount in warm milk or water once daily.',
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    await Settings.deleteMany({});
    await Settings.create({
      freeDeliveryThreshold: 499,
      deliveryFee: 49,
      gstPercentage: 0,
      contactEmail: 'support@baaliayurveda.com',
      contactPhone: '+91 82950 66245',
      storeName: 'Baali Ayurveda',
    });

    await User.deleteMany({});
    await User.create(users);
    console.log(`Seeded ${users.length} users`);

    await Category.deleteMany({});
    const createdCategories = await Category.create(categories);
    const categoryBySlug = new Map(createdCategories.map((c) => [c.slug, c._id]));
    console.log(`Seeded ${createdCategories.length} categories`);

    await Product.deleteMany({});
    const docs = products.map(({ categorySlug, ...rest }) => ({
      ...rest,
      brand: 'Baali Ayurveda',
      category: categoryBySlug.get(categorySlug),
      images: rest.image ? [{ url: rest.image, publicId: '' }] : [],
    }));
    await Product.create(docs);
    console.log(`Seeded ${docs.length} Baali Ayurveda products`);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
