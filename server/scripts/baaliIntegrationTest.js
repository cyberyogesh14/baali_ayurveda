/**
 * Baali Ayurveda end-to-end integration & hardening test suite.
 *
 * Covers:
 *   1. Baali Ayurveda catalogue: Hindi names, ingredients, benefits, category slug filtering, limit=200
 *   2. Guest checkout (`POST /api/orders/guest`): validation, server-side pricing, atomic stock
 *   3. Concurrency: simultaneous guest orders never oversell stock
 *   4. Admin guest-order cancellation: restores stock safely without F-07 regression
 *   5. Contact endpoint (`POST /api/contact`): validation, XSS sanitization, admin management
 *   6. Health & readiness endpoints
 *
 * Run: node scripts/baaliIntegrationTest.js
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '5106';
process.env.JWT_SECRET = 'baali_integration_test_secret_32chars';
process.env.JWT_EXPIRES_IN = '1d';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.API_RATE_LIMIT_MAX = '100000';
process.env.ORDER_RATE_LIMIT_MAX = '100000';

delete process.env.RAZORPAY_KEY_ID;
delete process.env.RAZORPAY_KEY_SECRET;
delete process.env.RAZORPAY_WEBHOOK_SECRET;
delete process.env.EMAIL_USER;
delete process.env.EMAIL_PASS;
delete process.env.EMAIL_HOST;

const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_ROOT = path.resolve(__dirname, '..');
const BASE = `http://127.0.0.1:${process.env.PORT}`;

const results = [];
let currentSuite = '';

const suite = (name) => {
  currentSuite = name;
  console.log(`\n\x1b[1m${name}\x1b[0m`);
};

const check = async (label, fn) => {
  try {
    await fn();
    results.push({ suite: currentSuite, label, ok: true });
    console.log(`  \x1b[32mPASS\x1b[0m  ${label}`);
  } catch (error) {
    results.push({ suite: currentSuite, label, ok: false, error: error.message });
    console.log(`  \x1b[31mFAIL\x1b[0m  ${label}\n        ${error.message}`);
  }
};

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg || 'Assertion failed');
};

const assertEqual = (actual, expected, msg) => {
  if (actual !== expected) {
    throw new Error(`${msg || 'Mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
};

const api = async (method, url, { token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${url}`, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* non-JSON */
  }
  return { status: res.status, body: json, text };
};

const main = async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri('baali_integration_test');

  require(path.join(SERVER_ROOT, 'server.js'));
  const mongoose = require(path.join(SERVER_ROOT, 'node_modules/mongoose'));
  for (let i = 0; i < 60 && mongoose.connection.readyState !== 1; i += 1) {
    await new Promise((r) => setTimeout(r, 200));
  }

  const Category = require(path.join(SERVER_ROOT, 'models/Category'));
  const Product = require(path.join(SERVER_ROOT, 'models/Product'));
  const User = require(path.join(SERVER_ROOT, 'models/User'));
  const Order = require(path.join(SERVER_ROOT, 'models/Order'));
  const Settings = require(path.join(SERVER_ROOT, 'models/Settings'));
  const ContactMessage = require(path.join(SERVER_ROOT, 'models/ContactMessage'));
  const emailService = require(path.join(SERVER_ROOT, 'services/emailService'));
  const { generateToken } = require(path.join(SERVER_ROOT, 'utils/generateToken'));

  let lastCapturedOtp = '';
  let lastWelcomeEmail = null;
  emailService.sendVerificationOtpEmail = async ({ otp }) => {
    lastCapturedOtp = otp;
    return true;
  };
  emailService.sendWelcomeEmail = async (payload) => {
    lastWelcomeEmail = payload;
    return true;
  };
  emailService.sendOrderConfirmationEmail = async () => true;
  emailService.sendOrderStatusEmail = async () => true;

  await Settings.deleteMany({});
  await Settings.create({
    freeDeliveryThreshold: 499,
    deliveryFee: 49,
    gstPercentage: 0,
    contactEmail: 'support@baaliayurveda.com',
    contactPhone: '+91 82950 66245',
    storeName: 'Baali Ayurveda',
  });

  const oralCat = await Category.create({ name: 'Oral Care', slug: 'oral-care' });
  const skinCat = await Category.create({ name: 'Skin Care', slug: 'skin-care' });

  const dantmanjan = await Product.create({
    name: 'Herbal Dantmanjan',
    nameHi: 'हर्बल दंतमंजन',
    slug: 'herbal-dantmanjan',
    sku: 'BA-ORAL-001',
    category: oralCat._id,
    price: 360,
    mrp: 450,
    stock: 20,
    featured: true,
    isActive: true,
    image: 'https://example.com/dantmanjan.png',
    gallery: ['https://example.com/dantmanjan.png'],
    short: 'Ayurvedic tooth powder',
    description: 'Traditional tooth powder with neem and clove.',
    benefits: ['Supports healthy gums'],
    ingredients: ['Neem', 'Clove', 'Triphala'],
    usage: 'Use twice daily.',
    badge: 'Bestseller',
  });

  const faceWash = await Product.create({
    name: 'Herbal Face Wash',
    nameHi: 'हर्बल फेस वॉश',
    slug: 'herbal-face-wash',
    sku: 'BA-SKIN-001',
    category: skinCat._id,
    price: 199,
    mrp: 260,
    stock: 3,
    featured: true,
    isActive: true,
    image: 'https://example.com/facewash.png',
    ingredients: ['Neem', 'Tulsi'],
  });

  const hiddenItem = await Product.create({
    name: 'Hidden Elixir',
    slug: 'hidden-elixir',
    category: skinCat._id,
    price: 500,
    mrp: 500,
    stock: 5,
    isActive: false,
  });

  const admin = await User.create({
    name: 'Baali Admin',
    email: 'admin@baaliayurveda.com',
    password: 'StrongPassword@123',
    role: 'admin',
    isActive: true,
    emailVerified: true,
  });
  const customer = await User.create({
    name: 'Baali Customer',
    email: 'cust@baaliayurveda.com',
    password: 'StrongPassword@123',
    role: 'customer',
    isActive: true,
    emailVerified: true,
  });
  const adminToken = generateToken(admin._id, admin.role, admin.tokenVersion);
  const custToken = generateToken(customer._id, customer.role, customer.tokenVersion);

  suite('1. Baali Ayurveda catalogue & slug filtering');

  await check('GET /api/products?limit=200 returns Baali products with Ayurvedic fields', async () => {
    const res = await api('GET', '/api/products?limit=200');
    assertEqual(res.status, 200, 'status');
    assertEqual(res.body.data.length, 2, 'only active products returned');
    const item = res.body.data.find((p) => p.slug === 'herbal-dantmanjan');
    assert(item, 'dantmanjan returned');
    assertEqual(item.nameHi, 'हर्बल दंतमंजन', 'nameHi present');
    assert(Array.isArray(item.ingredients) && item.ingredients.includes('Neem'), 'ingredients present');
  });

  await check('GET /api/products?category=oral-care resolves category slug', async () => {
    const res = await api('GET', '/api/products?category=oral-care');
    assertEqual(res.status, 200, 'status');
    assertEqual(res.body.data.length, 1, 'filtered count');
    assertEqual(res.body.data[0].slug, 'herbal-dantmanjan', 'matched oral-care');
  });

  await check('GET /api/products/slug/herbal-dantmanjan returns product detail', async () => {
    const res = await api('GET', '/api/products/slug/herbal-dantmanjan');
    assertEqual(res.status, 200, 'status');
    assertEqual(res.body.data.badge, 'Bestseller', 'badge present');
  });

  await check('Search matches Ayurvedic ingredients', async () => {
    const res = await api('GET', '/api/products/search?q=Triphala');
    assertEqual(res.status, 200, 'status');
    assertEqual(res.body.data.length, 1, 'matched ingredient');
    assertEqual(res.body.data[0].slug, 'herbal-dantmanjan', 'slug');
  });

  suite('2. Guest checkout security, pricing, and stock reservation');

  const validCustomer = {
    firstName: 'Aarav',
    lastName: 'Sharma',
    email: 'aarav@example.com',
    phone: '9876543210',
    address: '12 MG Road',
    city: 'Jind',
    state: 'Haryana',
    pincode: '126102',
  };

  await check('rejects invalid email and incomplete address', async () => {
    const badEmail = await api('POST', '/api/orders/guest', {
      body: { customer: { ...validCustomer, email: 'bad' }, payment: 'cod', items: [{ slug: 'herbal-dantmanjan', qty: 1 }] },
    });
    assertEqual(badEmail.status, 400, 'bad email');

    const badPin = await api('POST', '/api/orders/guest', {
      body: { customer: { ...validCustomer, pincode: '12' }, payment: 'cod', items: [{ slug: 'herbal-dantmanjan', qty: 1 }] },
    });
    assertEqual(badPin.status, 400, 'bad pincode');
  });

  await check('rejects inactive products and client-forged totals are ignored', async () => {
    const inactive = await api('POST', '/api/orders/guest', {
      body: { customer: validCustomer, payment: 'cod', items: [{ slug: 'hidden-elixir', qty: 1 }] },
    });
    assertEqual(inactive.status, 400, 'hidden product rejected');

    // Attempt to send price: 1, totalAmount: 1 in payload -> server must use DB price 360 + 49 shipping
    // Wait: gross MRP is 450 (< 499 threshold), so shippingFee = 49, subtotal = 360, total = 409!
    const forged = await api('POST', '/api/orders/guest', {
      body: {
        customer: validCustomer,
        payment: 'cod',
        items: [{ slug: 'herbal-dantmanjan', qty: 1, price: 1 }],
        totalAmount: 1,
      },
    });
    assertEqual(forged.status, 201, `order created: ${forged.text}`);
    assertEqual(forged.body.data.subtotal, 360, 'server subtotal');
    assertEqual(forged.body.data.shippingFee, 49, 'server shipping');
    assertEqual(forged.body.data.totalAmount, 409, 'server total');
    assert(forged.body.data.orderNumber.startsWith('BA'), `BA prefix: ${forged.body.data.orderNumber}`);
    assertEqual(forged.body.order.total, 409, 'client summary total');
  });

  await check('guest UPI/Card starts pending (never falsely paid)', async () => {
    const res = await api('POST', '/api/orders/guest', {
      body: { customer: validCustomer, payment: 'upi', items: [{ slug: 'herbal-dantmanjan', qty: 1 }] },
    });
    assertEqual(res.status, 201, 'status');
    assertEqual(res.body.data.paymentMethod, 'online', 'paymentMethod');
    assertEqual(res.body.data.paymentStatus, 'pending', 'never faked paid');
    assertEqual(res.body.data.paymentChannel, 'upi', 'paymentChannel stored');
  });

  await check('concurrent guest checkouts never oversell stock', async () => {
    // faceWash has stock=3
    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        api('POST', '/api/orders/guest', {
          body: { customer: validCustomer, payment: 'cod', items: [{ slug: 'herbal-face-wash', qty: 1 }] },
        })
      )
    );
    const created = responses.filter((r) => r.status === 201);
    const rejected = responses.filter((r) => r.status === 400 || r.status === 409);
    assertEqual(created.length, 3, `expected 3 created, got ${created.length}`);
    assertEqual(rejected.length, 7, `expected 7 rejected, got ${rejected.length}`);
    const after = await Product.findById(faceWash._id).lean();
    assertEqual(after.stock, 0, 'stock landed cleanly on 0');
    assertEqual(after.isActive, false, 'auto-deactivated on stockout');
  });

  await check('admin cancelling guest order restores stock and handles null user', async () => {
    const guestOrder = await Order.findOne({
      isGuest: true,
      'items.product': faceWash._id,
      'items.deactivatedByStockOut': true,
    }).lean();
    assert(guestOrder, 'stock-out guest order exists');
    const res = await api('PUT', `/api/admin/orders/${guestOrder._id}/status`, {
      token: adminToken,
      body: { orderStatus: 'cancelled', note: 'Customer requested cancel' },
    });
    assertEqual(res.status, 200, `cancel status: ${res.text}`);
    const after = await Product.findById(faceWash._id).lean();
    assertEqual(after.stock, 1, 'stock restored by 1');
    assertEqual(after.isActive, true, 'reactivated because deactivatedByStockOut was true');
  });

  suite('3. Contact endpoint & XSS sanitization');

  await check('rejects invalid contact payloads', async () => {
    const bad = await api('POST', '/api/contact', {
      body: { name: 'A', email: 'not-email', message: 'hi' },
    });
    assertEqual(bad.status, 400, 'status');
  });

  await check('sanitizes HTML/XSS and stores contact message for admin review', async () => {
    const res = await api('POST', '/api/contact', {
      body: {
        name: '<b>Priya</b>',
        email: 'priya@example.com',
        subject: '<script>alert(1)</script>Product Query',
        message: 'Hello <img src=x onerror=alert(1)> I want info on Ashwagandha.',
      },
    });
    assertEqual(res.status, 201, `contact status: ${res.text}`);
    const stored = await ContactMessage.findById(res.body.data.id).lean();
    assert(!stored.subject.includes('<script>'), 'script stripped from subject');
    assert(!stored.message.includes('onerror'), 'img tag stripped from message');
    assertEqual(stored.name, 'Priya', 'tags stripped from name');

    const custList = await api('GET', '/api/admin/contacts', { token: custToken });
    assertEqual(custList.status, 403, 'customer blocked from admin contacts');

    const adminList = await api('GET', '/api/admin/contacts', { token: adminToken });
    assertEqual(adminList.status, 200, 'admin reads contacts');
    assertEqual(adminList.body.data.length, 1, 'one contact message');
  });

  suite('4. Health & readiness endpoints');

  await check('/health and /ready report Baali Ayurveda status without secrets', async () => {
    const h = await api('GET', '/health');
    assertEqual(h.status, 200, 'health 200');
    assert(h.body.message.includes('Baali Ayurveda'), 'branded health message');

    const r = await api('GET', '/ready');
    assertEqual(r.status, 200, 'ready 200');
    assertEqual(r.body.ready, true, 'ready true');
  });

  suite('5. Signup OTP verification & login flow');

  await check('register sends OTP, blocks login until verified, then verifies and logs in', async () => {
    lastCapturedOtp = '';
    lastWelcomeEmail = null;

    const reg = await api('POST', '/api/auth/register', {
      body: {
        name: 'Meera Verma',
        email: 'meera@example.com',
        phone: '9876501234',
        password: 'StrongPassword@123',
        termsAccepted: true,
      },
    });
    assertEqual(reg.status, 201, `register: ${reg.text}`);
    assertEqual(reg.body.requiresVerification, true, 'requiresVerification');
    assert(/^\d{6}$/.test(lastCapturedOtp), '6-digit OTP sent via emailService');

    const blockedLogin = await api('POST', '/api/auth/login', {
      body: { email: 'meera@example.com', password: 'StrongPassword@123' },
    });
    assertEqual(blockedLogin.status, 401, 'unverified login blocked');
    assertEqual(blockedLogin.body.requiresVerification, true, 'login signals requiresVerification');

    const verify = await api('POST', '/api/auth/verify-email-otp', {
      body: { email: 'meera@example.com', otp: lastCapturedOtp },
    });
    assertEqual(verify.status, 200, `verify OTP: ${verify.text}`);
    assert(verify.body.token, 'JWT returned on verify');
    assertEqual(verify.body.user.email, 'meera@example.com', 'user returned on verify');
    assert(lastWelcomeEmail && lastWelcomeEmail.to === 'meera@example.com', 'welcome email sent');

    const me = await api('GET', '/api/auth/me', { token: verify.body.token });
    assertEqual(me.status, 200, 'me status');
    assertEqual(me.body.user.emailVerified, true, 'user is emailVerified');
  });

  suite('6. Admin product CRUD, settings, and thermal invoice');

  await check('admin can list all products, create, edit, soft-delete, and permanently delete', async () => {
    const custDenied = await api('GET', '/api/admin/products', { token: custToken });
    assertEqual(custDenied.status, 403, 'customer blocked from /api/admin/products');

    const listBefore = await api('GET', '/api/admin/products', { token: adminToken });
    assertEqual(listBefore.status, 200, 'admin products list');
    assertEqual(listBefore.body.data.length, 3, 'includes both active and inactive products');

    const created = await api('POST', '/api/products', {
      token: adminToken,
      body: {
        name: 'Neem Tulsi Balm',
        nameHi: 'नीम तुलसी बाम',
        category: skinCat._id,
        price: 180,
        mrp: 200,
        stock: 25,
        image: 'https://example.com/balm.png',
        benefits: ['Soothes skin'],
        ingredients: ['Neem', 'Tulsi'],
      },
    });
    assertEqual(created.status, 201, `create product: ${created.text}`);
    const pid = created.body.data._id;

    const updated = await api('PUT', `/api/products/${pid}`, {
      token: adminToken,
      body: {
        price: 150,
        existingImages: [{ url: 'https://example.com/balm-v2.png', publicId: '' }],
      },
    });
    assertEqual(updated.status, 200, `update product: ${updated.text}`);
    assertEqual(updated.body.data.discount, 25, 'recalculates discount against existing MRP');
    assertEqual(updated.body.data.image, 'https://example.com/balm-v2.png', 'syncs primary image');

    const softDel = await api('DELETE', `/api/products/${pid}`, { token: adminToken });
    assertEqual(softDel.status, 200, 'soft delete');

    const permDel = await api('DELETE', `/api/admin/products/${pid}/permanent`, { token: adminToken });
    assertEqual(permDel.status, 200, 'permanent delete');
  });

  await check('POST /api/products handles FormData, string arrays, aliases, duplicate SKU, and missing Cloudinary gracefully', async () => {
    const savedCloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const savedApiKey = process.env.CLOUDINARY_API_KEY;
    const savedApiSecret = process.env.CLOUDINARY_API_SECRET;
    delete process.env.CLOUDINARY_CLOUD_NAME;
    delete process.env.CLOUDINARY_API_KEY;
    delete process.env.CLOUDINARY_API_SECRET;

    try {
      // 1. Multipart FormData without images and without Cloudinary configured
      const fd = new FormData();
      fd.append('name', 'हर्बल चूर्ण');
      fd.append('category', String(oralCat._id));
      fd.append('sellingPrice', '220');
      fd.append('mrp', '260');
      fd.append('stockQuantity', '15');
      fd.append('keyBenefits', 'Aids digestion\nBoosts immunity');
      fd.append('ingredients', 'Triphala, Ginger, Black Salt');
      fd.append('isFeatured', 'true');

      const formRes = await fetch(`${BASE}/api/products`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd,
      });
      const formJson = await formRes.json();
      assertEqual(formRes.status, 201, `multipart without images: ${JSON.stringify(formJson)}`);
      assertEqual(formJson.data.price, 220, 'sellingPrice alias mapped');
      assertEqual(formJson.data.stock, 15, 'stockQuantity alias mapped');
      assertEqual(formJson.data.featured, true, 'isFeatured alias mapped');
      assertEqual(formJson.data.benefits.length, 2, 'newline keyBenefits parsed');
      assertEqual(formJson.data.ingredients.length, 3, 'comma ingredients parsed');
      assert(Boolean(formJson.data.slug), 'non-empty fallback slug for non-ASCII name');

      // 2. Duplicate SKU returns 400 instead of 500
      const dupSku = await api('POST', '/api/products', {
        token: adminToken,
        body: {
          name: 'Another Dantmanjan',
          category: oralCat._id,
          price: 300,
          mrp: 350,
          sku: 'BA-ORAL-001',
        },
      });
      assertEqual(dupSku.status, 400, `duplicate SKU returns 400: ${dupSku.text}`);
      assert(dupSku.body.message.includes('BA-ORAL-001'), 'duplicate SKU message mentions SKU');

      // 3. Invalid enum or negative stock returns 400 instead of 500
      const badStock = await api('POST', '/api/products', {
        token: adminToken,
        body: {
          name: 'Negative Stock Item',
          category: oralCat._id,
          price: 100,
          mrp: 120,
          stock: -5,
        },
      });
      assertEqual(badStock.status, 400, `negative stock returns 400: ${badStock.text}`);

      const badCondition = await api('POST', '/api/products', {
        token: adminToken,
        body: {
          name: 'Bad Enum Item',
          category: oralCat._id,
          price: 100,
          mrp: 120,
          condition: 'broken_enum',
        },
      });
      assertEqual(badCondition.status, 400, `invalid condition returns 400: ${badCondition.text}`);

      // 4. Image upload when Cloudinary is missing returns 503 instead of 500
      const fdWithFile = new FormData();
      fdWithFile.append('name', 'Photo Product');
      fdWithFile.append('category', String(oralCat._id));
      fdWithFile.append('price', '100');
      fdWithFile.append('mrp', '120');
      fdWithFile.append('images', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), 'test.png');

      const uploadRes = await fetch(`${BASE}/api/products`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fdWithFile,
      });
      assertEqual(uploadRes.status, 503, `missing cloudinary returns 503 (got ${uploadRes.status})`);

      // Cleanup created product
      await api('DELETE', `/api/admin/products/${formJson.data._id}/permanent`, { token: adminToken });
    } finally {
      if (savedCloudName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = savedCloudName;
      if (savedApiKey !== undefined) process.env.CLOUDINARY_API_KEY = savedApiKey;
      if (savedApiSecret !== undefined) process.env.CLOUDINARY_API_SECRET = savedApiSecret;
    }
  });

  await check('Cloudinary HTTP 403 upload error returns 503 cleanly without unhandledRejection', async () => {
    const https = require('https');
    const { PassThrough, EventEmitter } = require('stream');
    const { cloudinary } = require(path.join(SERVER_ROOT, 'config/cloudinary'));

    const savedCloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const savedApiKey = process.env.CLOUDINARY_API_KEY;
    const savedApiSecret = process.env.CLOUDINARY_API_SECRET;
    process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
    process.env.CLOUDINARY_API_KEY = '1234567890';
    process.env.CLOUDINARY_API_SECRET = 'test-secret';
    cloudinary.config({
      cloud_name: 'test-cloud',
      api_key: '1234567890',
      api_secret: 'test-secret',
    });

    let unhandledTriggered = false;
    const onUnhandled = () => {
      unhandledTriggered = true;
    };
    process.on('unhandledRejection', onUnhandled);

    const origHttpsRequest = https.request;
    https.request = (_opts, cb) => {
      const reqStream = new PassThrough();
      reqStream.setTimeout = () => {};
      reqStream.abort = () => {};
      reqStream.on('finish', () => {
        const res = new EventEmitter();
        res.statusCode = 403;
        cb(res);
        process.nextTick(() => res.emit('end'));
      });
      return reqStream;
    };

    try {
      const fd403 = new FormData();
      fd403.append('name', 'Cloudinary 403 Test');
      fd403.append('category', String(oralCat._id));
      fd403.append('price', '100');
      fd403.append('mrp', '120');
      fd403.append('images', new Blob([Buffer.from([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' }), 'test.png');

      const res = await fetch(`${BASE}/api/products`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: fd403,
      });
      const json = await res.json();
      await new Promise((r) => setTimeout(r, 30));

      assertEqual(res.status, 503, `403 from Cloudinary maps to 503: ${JSON.stringify(json)}`);
      assert(json.message.includes('HTTP 403'), 'descriptive 403 error message returned');
      assertEqual(unhandledTriggered, false, 'no unhandledRejection fired by cloudinary upload_stream');
    } finally {
      https.request = origHttpsRequest;
      process.removeListener('unhandledRejection', onUnhandled);
      if (savedCloudName !== undefined) process.env.CLOUDINARY_CLOUD_NAME = savedCloudName;
      else delete process.env.CLOUDINARY_CLOUD_NAME;
      if (savedApiKey !== undefined) process.env.CLOUDINARY_API_KEY = savedApiKey;
      else delete process.env.CLOUDINARY_API_KEY;
      if (savedApiSecret !== undefined) process.env.CLOUDINARY_API_SECRET = savedApiSecret;
      else delete process.env.CLOUDINARY_API_SECRET;
    }
  });

  await check('CORS allows production domains and Vercel preview deployments, blocks unknown origins', async () => {
    const previewRes = await fetch(`${BASE}/health`, {
      headers: { Origin: 'https://baaliayurveda-64q2atpxn-cyber-yogesh-s-projects.vercel.app' },
    });
    assertEqual(previewRes.status, 200, 'vercel preview origin allowed');
    assertEqual(
      previewRes.headers.get('access-control-allow-origin'),
      'https://baaliayurveda-64q2atpxn-cyber-yogesh-s-projects.vercel.app',
      'echoes preview origin'
    );

    const prodRes = await fetch(`${BASE}/health`, {
      headers: { Origin: 'https://baaliayurveda.digital' },
    });
    assertEqual(prodRes.status, 200, 'production origin allowed');
    assertEqual(
      prodRes.headers.get('access-control-allow-origin'),
      'https://baaliayurveda.digital',
      'echoes production origin'
    );

    const blockedRes = await fetch(`${BASE}/health`, {
      headers: { Origin: 'https://evil-attacker.example' },
    });
    assertEqual(blockedRes.status, 403, 'unknown origin rejected with 403');
  });

  await check('admin settings update and auto-prepared thermal invoice endpoint work', async () => {
    const settingsRes = await api('PUT', '/api/admin/settings', {
      token: adminToken,
      body: {
        storeAddress: 'SCO 14, Jind, Haryana',
        gstin: '06ABCDE1234F1Z5',
        invoiceFooter: 'Pure Ayurveda Always',
      },
    });
    assertEqual(settingsRes.status, 200, `settings: ${settingsRes.text}`);

    const order = await Order.findOne({ orderNumber: /^BA/ }).lean();
    assert(order, 'order exists');
    const invRes = await api('GET', `/api/admin/orders/${order._id}/invoice`, {
      token: adminToken,
    });
    assertEqual(invRes.status, 200, `invoice: ${invRes.text}`);
    assertEqual(invRes.body.data.invoiceNumber, `INV-${order.orderNumber}`, 'auto invoice number');
    assertEqual(invRes.body.data.store.gstin, '06ABCDE1234F1Z5', 'store GSTIN on invoice');
    assertEqual(invRes.body.data.store.footer, 'Pure Ayurveda Always', 'custom footer on invoice');
    assert(invRes.body.data.items.length > 0, 'invoice has itemized lines');
  });

  suite('7. Google OAuth ID-token sign-in, linking & security');

  await check('google config, RS256 verification, user creation, account linking, and rejections', async () => {
    const crypto = require('crypto');
    const googleAuthService = require(path.join(SERVER_ROOT, 'services/googleAuthService'));

    delete process.env.GOOGLE_CLIENT_ID;
    googleAuthService.clearJwksCache();

    const disabledCfg = await api('GET', '/api/auth/google/config');
    assertEqual(disabledCfg.status, 200, 'config 200 when disabled');
    assertEqual(disabledCfg.body.enabled, false, 'disabled without GOOGLE_CLIENT_ID');

    const unconfiguredPost = await api('POST', '/api/auth/google', {
      body: { credential: 'anything' },
    });
    assertEqual(unconfiguredPost.status, 503, '503 when GOOGLE_CLIENT_ID missing');

    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
    });
    const publicJwk = publicKey.export({ format: 'jwk' });
    publicJwk.kid = 'test-google-kid-1';
    publicJwk.alg = 'RS256';
    publicJwk.use = 'sig';

    const TEST_CLIENT_ID = 'test-baali-google-client-id.apps.googleusercontent.com';
    process.env.GOOGLE_CLIENT_ID = TEST_CLIENT_ID;
    googleAuthService.clearJwksCache();
    googleAuthService.fetchGoogleJwks = async () => ({
      keys: [publicJwk],
      ttlMs: 300000,
    });

    const signGoogleJwt = (claims, headerOverrides = {}) => {
      const header = { alg: 'RS256', typ: 'JWT', kid: 'test-google-kid-1', ...headerOverrides };
      const nowSec = Math.floor(Date.now() / 1000);
      const payload = {
        iss: 'https://accounts.google.com',
        aud: TEST_CLIENT_ID,
        iat: nowSec,
        exp: nowSec + 3600,
        sub: 'google-sub-1001',
        email: 'ananya.google@example.com',
        email_verified: true,
        name: 'Ananya Sharma',
        picture: 'https://lh3.googleusercontent.com/a/test-avatar',
        ...claims,
      };
      const h = Buffer.from(JSON.stringify(header)).toString('base64url');
      const p = Buffer.from(JSON.stringify(payload)).toString('base64url');
      const sig = crypto.sign('RSA-SHA256', Buffer.from(`${h}.${p}`), privateKey).toString('base64url');
      return `${h}.${p}.${sig}`;
    };

    const enabledCfg = await api('GET', '/api/auth/google/config');
    assertEqual(enabledCfg.status, 200, 'config 200 when enabled');
    assertEqual(enabledCfg.body.enabled, true, 'enabled true');
    assertEqual(enabledCfg.body.clientId, TEST_CLIENT_ID, 'returns public clientId');

    // Reject forged/malformed/wrong-aud/expired/unverified-email tokens
    const badFormat = await api('POST', '/api/auth/google', { body: { credential: 'not.a.jwt' } });
    assertEqual(badFormat.status, 401, 'rejects malformed signature');

    const wrongAud = await api('POST', '/api/auth/google', {
      body: { credential: signGoogleJwt({ aud: 'other-client-id' }) },
    });
    assertEqual(wrongAud.status, 401, 'rejects wrong audience');

    const expiredTok = await api('POST', '/api/auth/google', {
      body: { credential: signGoogleJwt({ exp: Math.floor(Date.now() / 1000) - 600 }) },
    });
    assertEqual(expiredTok.status, 401, 'rejects expired token');

    const unverifiedEmail = await api('POST', '/api/auth/google', {
      body: { credential: signGoogleJwt({ email_verified: false }) },
    });
    assertEqual(unverifiedEmail.status, 401, 'rejects unverified Google email');

    // Create new user via Google Sign-In
    lastWelcomeEmail = null;
    const createdGoogle = await api('POST', '/api/auth/google', {
      body: { credential: signGoogleJwt({}) },
    });
    assertEqual(createdGoogle.status, 200, `google signup: ${createdGoogle.text}`);
    assertEqual(createdGoogle.body.isNewUser, true, 'isNewUser true');
    assert(createdGoogle.body.token, 'JWT issued');
    assertEqual(createdGoogle.body.user.email, 'ananya.google@example.com', 'email matches');
    assertEqual(createdGoogle.body.user.authProvider, 'google', 'authProvider google');
    assertEqual(createdGoogle.body.user.emailVerified, true, 'emailVerified true');
    assert(!('googleId' in createdGoogle.body.user), 'googleId never leaked in response');
    assert(lastWelcomeEmail && lastWelcomeEmail.to === 'ananya.google@example.com', 'welcome email sent');

    const meRes = await api('GET', '/api/auth/me', { token: createdGoogle.body.token });
    assertEqual(meRes.status, 200, '/me works with Google-issued JWT');
    assert(!('googleId' in meRes.body.user), 'googleId never leaked on /me');

    // Attempting password login on a Google-only user fails gracefully with 401
    const pwAttempt = await api('POST', '/api/auth/login', {
      body: { email: 'ananya.google@example.com', password: 'SomePassword@123' },
    });
    assertEqual(pwAttempt.status, 401, 'password login on Google-only account returns 401');

    // Subsequent Google login reuses the same account
    const secondLogin = await api('POST', '/api/auth/google', {
      body: { credential: signGoogleJwt({}) },
    });
    assertEqual(secondLogin.status, 200, 'repeat google login succeeds');
    assertEqual(secondLogin.body.isNewUser, false, 'isNewUser false on repeat login');
    assertEqual(secondLogin.body.user._id, createdGoogle.body.user._id, 'same user id');

    // Account linking: existing unverified local user gets linked & verified
    const localReg = await api('POST', '/api/auth/register', {
      body: {
        name: 'Vikram Patel',
        email: 'vikram@example.com',
        password: 'StrongPassword@123',
        termsAccepted: true,
      },
    });
    assertEqual(localReg.status, 201, 'local register created');

    const linkedGoogle = await api('POST', '/api/auth/google', {
      body: {
        credential: signGoogleJwt({
          sub: 'google-sub-2002',
          email: 'vikram@example.com',
          name: 'Vikram Patel',
        }),
      },
    });
    assertEqual(linkedGoogle.status, 200, `link existing local account: ${linkedGoogle.text}`);
    assertEqual(linkedGoogle.body.isNewUser, false, 'linked existing user');
    assertEqual(linkedGoogle.body.user.emailVerified, true, 'emailVerified marked true on link');

    // Pre-hijacking prevention: linking an unverified local account clears its password
    const localPwLogin = await api('POST', '/api/auth/login', {
      body: { email: 'vikram@example.com', password: 'StrongPassword@123' },
    });
    assertEqual(localPwLogin.status, 401, 'unverified pre-created password is cleared on Google linking');

    // Verified local account keeps its password after Google linking
    await User.create({
      name: 'Verified Local',
      email: 'verified.local@example.com',
      password: 'StrongPassword@123',
      emailVerified: true,
      emailVerifiedAt: new Date(),
      termsAccepted: true,
      termsAcceptedAt: new Date(),
    });
    const linkedVerifiedGoogle = await api('POST', '/api/auth/google', {
      body: {
        credential: signGoogleJwt({
          sub: 'google-sub-3003',
          email: 'verified.local@example.com',
          name: 'Verified Local',
        }),
      },
    });
    assertEqual(linkedVerifiedGoogle.status, 200, 'verified local account links with Google');
    const verifiedPwLogin = await api('POST', '/api/auth/login', {
      body: { email: 'verified.local@example.com', password: 'StrongPassword@123' },
    });
    assertEqual(verifiedPwLogin.status, 200, 'verified local password login still works after linking');

    // Different googleId claiming the same email is rejected with 409
    const conflictGoogle = await api('POST', '/api/auth/google', {
      body: {
        credential: signGoogleJwt({
          sub: 'google-sub-9999',
          email: 'vikram@example.com',
        }),
      },
    });
    assertEqual(conflictGoogle.status, 409, 'conflicting googleId rejected');

    // Deactivated user cannot sign in with Google
    await User.findByIdAndUpdate(createdGoogle.body.user._id, { isActive: false });
    const deactivatedLogin = await api('POST', '/api/auth/google', {
      body: { credential: signGoogleJwt({}) },
    });
    assertEqual(deactivatedLogin.status, 401, 'deactivated user blocked');
  });

  console.log('\n' + '='.repeat(70));
  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);
  console.log(`\x1b[1mTOTAL: ${passed}/${results.length} passed\x1b[0m`);
  if (failed.length) {
    console.log('\n\x1b[31mFAILURES:\x1b[0m');
    failed.forEach((f) => console.log(`  - [${f.suite}] ${f.label}\n      ${f.error}`));
  }
  console.log('='.repeat(70));

  await mongoose.disconnect();
  await mongod.stop();
  process.exit(failed.length ? 1 : 0);
};

main().catch((err) => {
  console.error('Harness crashed:', err);
  process.exit(1);
});
