export const categories = [
  { id: 'all', label: 'All Products' },
  { id: 'oral-care', label: 'Oral Care' },
  { id: 'bath-body', label: 'Bath & Body' },
  { id: 'hair-care', label: 'Hair Care' },
  { id: 'skin-care', label: 'Skin Care' },
  { id: 'wellness', label: 'Wellness' },
];

const IMAGE_DANTMANJAN =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_hmjscxhmjscxhmjs%20(2).png';
const IMAGE_SOAP =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_hmjscxhmjscxhmjs%20(2).png';
const IMAGE_SHAMPOO =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_hmjscxhmjscxhmjs.png';
const IMAGE_FACEWASH =
  'https://ik.imagekit.io/cyberyogesh14/Gemini_Generated_Image_8dmiha8dmiha8dmi.png';

export const products = [
  {
    id: 'herbal-dantmanjan',
    slug: 'herbal-dantmanjan',
    name: 'Herbal Dantmanjan',
    nameHi: 'हर्बल दंतमंजन',
    category: 'oral-care',
    price: 360,
    mrp: 450,
    image: IMAGE_DANTMANJAN,
    gallery: [IMAGE_DANTMANJAN],
    short:
      'नीम, लौंग, त्रिफला और प्राकृतिक जड़ी-बूटियों से बना पारंपरिक आयुर्वेदिक दंतमंजन।',
    description:
      'A traditional Ayurvedic tooth powder crafted with neem, clove, triphala and a blend of natural herbs. It gently cleans teeth, supports healthy gums and keeps your breath fresh without harsh chemicals.',
    benefits: [
      'Fights plaque and supports healthy gums',
      'Helps keep breath naturally fresh',
      'Free from artificial colours and sweeteners',
    ],
    ingredients: ['Neem', 'Clove', 'Triphala', 'Rock Salt', 'Peppermint'],
    usage: 'Take a small amount on a clean toothbrush and brush gently for 2 minutes. Use twice daily.',
    rating: 4.8,
    reviews: 124,
    stock: 60,
    badge: 'Bestseller',
    featured: true,
  },
  {
    id: 'organic-herbal-soap',
    slug: 'organic-herbal-soap',
    name: 'Organic Herbal Soap',
    nameHi: 'ऑर्गेनिक साबुन',
    category: 'bath-body',
    price: 149,
    mrp: 199,
    image: IMAGE_SOAP,
    gallery: [IMAGE_SOAP],
    short:
      'प्राकृतिक जड़ी-बूटियों से बना हर्बल साबुन, जो त्वचा को स्वच्छ और ताज़ा महसूस कराए।',
    description:
      'A cold-processed herbal soap made with neem, aloe vera and natural oils. It cleanses gently while keeping the skin soft, supple and hydrated.',
    benefits: [
      'Gentle daily cleansing',
      'Helps soothe irritated skin',
      'No synthetic fragrance or parabens',
    ],
    ingredients: ['Neem', 'Aloe Vera', 'Coconut Oil', 'Olive Oil', 'Glycerine'],
    usage: 'Lather with water and massage over wet skin. Rinse thoroughly. Suitable for daily use.',
    rating: 4.6,
    reviews: 86,
    stock: 120,
    badge: 'Natural',
    featured: true,
  },
  {
    id: 'herbal-shampoo',
    slug: 'herbal-shampoo',
    name: 'Herbal Shampoo',
    nameHi: 'हर्बल शैम्पू',
    category: 'hair-care',
    price: 249,
    mrp: 320,
    image: IMAGE_SHAMPOO,
    gallery: [IMAGE_SHAMPOO],
    short:
      'प्राकृतिक जड़ी-बूटियों से समृद्ध हर्बल शैम्पू, जो बालों को साफ, मजबूत और स्वस्थ बनाए।',
    description:
      'A sulphate-free herbal shampoo enriched with bhringraj, amla and reetha. It cleanses the scalp, reduces hair fall and leaves hair soft, shiny and strong.',
    benefits: [
      'Reduces hair fall and breakage',
      'Cleanses without stripping natural oils',
      'Adds shine and volume',
    ],
    ingredients: ['Bhringraj', 'Amla', 'Reetha', 'Shikakai', 'Aloe Vera'],
    usage: 'Apply to wet hair, massage into the scalp and rinse well. Follow with a mild conditioner.',
    rating: 4.7,
    reviews: 156,
    stock: 75,
    badge: 'Sulphate Free',
    featured: true,
  },
  {
    id: 'herbal-face-wash',
    slug: 'herbal-face-wash',
    name: 'Herbal Face Wash',
    nameHi: 'हर्बल फेस वॉश',
    category: 'skin-care',
    price: 199,
    mrp: 260,
    image: IMAGE_FACEWASH,
    gallery: [IMAGE_FACEWASH],
    short:
      'प्राकृतिक निखार और हर दिन ताजगी देने वाला आयुर्वेदिक फेस वॉश।',
    description:
      'A gentle neem and tulsi face wash that removes impurities, controls excess oil and helps keep skin clear and radiant every day.',
    benefits: [
      'Deep-cleanses without drying',
      'Helps reduce acne and blemishes',
      'Refreshes and brightens dull skin',
    ],
    ingredients: ['Neem', 'Tulsi', 'Aloe Vera', 'Tea Tree', 'Rose Water'],
    usage: 'Wet your face, apply a small amount and massage in circles. Rinse with cool water.',
    rating: 4.7,
    reviews: 198,
    stock: 90,
    badge: 'Daily Care',
    featured: true,
  },
  {
    id: 'ashwagandha-root-powder',
    slug: 'ashwagandha-root-powder',
    name: 'Ashwagandha Root Powder',
    nameHi: 'अश्वगंधा पाउडर',
    category: 'wellness',
    price: 399,
    mrp: 499,
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYBynN_gP20iUL5hY5PChCZ4TrR2pdjw3HpG8H_jIV3XvHgsWJO7ed7M8&s=10',
    gallery: [
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYBynN_gP20iUL5hY5PChCZ4TrR2pdjw3HpG8H_jIV3XvHgsWJO7ed7M8&s=10',
    ],
    short: 'Natural stress relief and immunity booster. 100% organic.',
    description:
      'Pure ashwagandha root powder traditionally used to support calm energy, restful sleep and everyday immunity. Sourced from organically grown roots and finely milled for easy use.',
    benefits: ['Helps manage stress and fatigue', 'Supports strength and stamina', '100% organic and vegan'],
    ingredients: ['Ashwagandha Root'],
    usage: 'Mix half a teaspoon with warm milk or water once daily, or as directed by your physician.',
    rating: 4.8,
    reviews: 124,
    stock: 80,
    badge: 'Immunity',
    featured: false,
  },
  {
    id: 'kumkumadi-tailam',
    slug: 'kumkumadi-tailam',
    name: 'Kumkumadi Tailam',
    nameHi: 'कुमकुमादी तेल',
    category: 'skin-care',
    price: 899,
    mrp: 1099,
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjKtQpQErXDMTu2pmjR1hf1z5BlJaKBPJUs8KtbxgLWQ&s=10',
    gallery: [
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjKtQpQErXDMTu2pmjR1hf1z5BlJaKBPJUs8KtbxgLWQ&s=10',
    ],
    short: 'Ayurvedic face oil for glowing and radiant skin.',
    description:
      'A luxurious Ayurvedic facial oil made with saffron and a blend of 16 herbs. It nourishes deeply, evens skin tone and gives a natural, healthy glow.',
    benefits: ['Brightens and evens skin tone', 'Deeply nourishes dry skin', 'Made with saffron and 16 herbs'],
    ingredients: ['Saffron', 'Manjistha', 'Lotus', 'Sandalwood', 'Sesame Oil'],
    usage: 'Take 2-3 drops and gently massage onto clean face at night. Use daily for best results.',
    rating: 4.9,
    reviews: 89,
    stock: 40,
    badge: 'Premium',
    featured: false,
  },
  {
    id: 'bhringraj-hair-oil',
    slug: 'bhringraj-hair-oil',
    name: 'Pure Bhringraj Hair Oil',
    nameHi: 'भृंगराज हेयर ऑयल',
    category: 'hair-care',
    price: 450,
    mrp: 550,
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR14Xw06LIdZVcwwiNzglTH8JK6_8fhJ4SsXFgt4Cj_QQ&s=10',
    gallery: [
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR14Xw06LIdZVcwwiNzglTH8JK6_8fhJ4SsXFgt4Cj_QQ&s=10',
    ],
    short: 'Controls hair fall and promotes natural hair growth.',
    description:
      'A traditional bhringraj hair oil slow-infused with amla and brahmi. Regular use nourishes the scalp, reduces hair fall and supports thicker, healthier hair.',
    benefits: ['Reduces hair fall', 'Nourishes the scalp', 'Supports natural hair growth'],
    ingredients: ['Bhringraj', 'Amla', 'Brahmi', 'Coconut Oil', 'Sesame Oil'],
    usage: 'Massage into the scalp 2-3 times a week. Leave for an hour or overnight, then wash.',
    rating: 4.6,
    reviews: 256,
    stock: 65,
    badge: 'Hair Care',
    featured: false,
  },
  {
    id: 'triphala-churna',
    slug: 'triphala-churna',
    name: 'Triphala Churna',
    nameHi: 'त्रिफला चूर्ण',
    category: 'wellness',
    price: 249,
    mrp: 320,
    image:
      'https://www.iskconpbgifts.com/cdn/shop/files/triphala_1_20251023_001417_0000_1.png?v=1766578840&width=800',
    gallery: [
      'https://www.iskconpbgifts.com/cdn/shop/files/triphala_1_20251023_001417_0000_1.png?v=1766578840&width=800',
    ],
    short: 'Traditional herbal blend for digestion and detox.',
    description:
      'A classic Ayurvedic blend of amla, haritaki and bibhitaki. Triphala supports healthy digestion, gentle detox and regular bowel movements.',
    benefits: ['Supports healthy digestion', 'Gentle natural detox', 'Rich in antioxidants'],
    ingredients: ['Amla', 'Haritaki', 'Bibhitaki'],
    usage: 'Take half a teaspoon with warm water before bed, or as advised by a practitioner.',
    rating: 4.5,
    reviews: 76,
    stock: 95,
    badge: 'Detox',
    featured: false,
  },
  {
    id: 'himalayan-shilajit',
    slug: 'himalayan-shilajit',
    name: 'Himalayan Shilajit Resin',
    nameHi: 'शिलाजीत रेज़िन',
    category: 'wellness',
    price: 1299,
    mrp: 1599,
    image:
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDm8C4fu-CRS_Jy4ewltxd2mGrXtzuDWRtfHwSMnbLaaYsMjCIC-0ekq6-&s=10',
    gallery: [
      'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDm8C4fu-CRS_Jy4ewltxd2mGrXtzuDWRtfHwSMnbLaaYsMjCIC-0ekq6-&s=10',
    ],
    short: 'Pure and potent natural stamina and energy booster.',
    description:
      'Pure Himalayan shilajit resin, rich in fulvic acid and trace minerals. Traditionally used to support energy, stamina and overall vitality.',
    benefits: ['Supports stamina and energy', 'Rich in fulvic acid and minerals', 'Sourced from the Himalayas'],
    ingredients: ['Purified Shilajit Resin'],
    usage: 'Dissolve a pea-sized amount in warm milk or water once daily.',
    rating: 4.9,
    reviews: 412,
    stock: 35,
    badge: 'Vitality',
    featured: false,
  },
];

export const getProductBySlug = (slug) => products.find((product) => product.slug === slug);

export const getProductById = (id) => products.find((product) => product.id === id);

export const getFeaturedProducts = () => products.filter((product) => product.featured);

export const getRelatedProducts = (product, limit = 3) =>
  products
    .filter((item) => item.id !== product.id && item.category === product.category)
    .concat(products.filter((item) => item.id !== product.id && item.category !== product.category))
    .slice(0, limit);

export const formatPrice = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(
    value,
  );
