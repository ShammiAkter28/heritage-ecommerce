const crypto = require('node:crypto');
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const PORT = Number(process.env.PORT || 4000);

const BD_DIVISIONS = new Set([
  'Dhaka',
  'Chattogram',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Sylhet',
  'Rangpur',
  'Mymensingh'
]);

const PAYMENT_PROVIDERS = {
  BKASH: { provider: 'bKash Merchant Gateway', prefix: 'BKS', status: 'PAID' },
  NAGAD: { provider: 'Nagad Digital Payment', prefix: 'NGD', status: 'PAID' },
  ROCKET: { provider: 'DBBL Rocket Mobile Banking', prefix: 'RKT', status: 'PAID' },
  BD_CARD: { provider: 'SSLCommerz Bangladesh Card', prefix: 'SSL', status: 'PAID' },
  COD: { provider: 'Dhaka Heritage Courier COD', prefix: 'COD', status: 'PENDING_COD' }
};

const REGION_PRESETS = {
  BD: { name: 'Bangladesh', ipRegion: 'Dhaka, BD', defaultCurrency: 'BDT' },
  US: { name: 'United States', ipRegion: 'New York, US', defaultCurrency: 'USD' },
  GB: { name: 'United Kingdom', ipRegion: 'London, GB', defaultCurrency: 'GBP' },
  DE: { name: 'Germany / EU', ipRegion: 'Berlin, DE', defaultCurrency: 'EUR' },
  AE: { name: 'United Arab Emirates', ipRegion: 'Dubai, AE', defaultCurrency: 'USD' },
  JP: { name: 'Japan', ipRegion: 'Tokyo, JP', defaultCurrency: 'USD' },
  CA: { name: 'Canada', ipRegion: 'Toronto, CA', defaultCurrency: 'USD' },
  AU: { name: 'Australia', ipRegion: 'Sydney, AU', defaultCurrency: 'USD' }
};

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHash] = String(storedHash || '').split(':');
  if (!salt || !originalHash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(originalHash, 'hex'));
}

function parseCookies(cookieHeader = '') {
  const result = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) result[key] = val;
  }
  return result;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidBdPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '');
  return /^(\+?880|0)1[3-9]\d{8}$/.test(cleaned);
}

function normalizeBdPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s-]/g, '');
  if (cleaned.startsWith('+880')) return '0' + cleaned.slice(4);
  if (cleaned.startsWith('880')) return '0' + cleaned.slice(3);
  return cleaned;
}

function normalizeAnyPhone(phoneRaw, countryCode = 'BD') {
  const cleaned = String(phoneRaw || '').replace(/[\s()-]/g, '');
  if (!cleaned) return '';
  if (isValidBdPhone(cleaned)) return normalizeBdPhone(cleaned);
  if (countryCode !== 'BD' && /^\+?[1-9]\d{6,14}$/.test(cleaned)) {
    return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  }
  return cleaned;
}

function isValidOtpPhone(phoneRaw, countryCode = 'BD') {
  const cleaned = String(phoneRaw || '').replace(/[\s()-]/g, '');
  if (isValidBdPhone(cleaned)) return true;
  return countryCode !== 'BD' && /^\+?[1-9]\d{6,14}$/.test(cleaned);
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp || '').trim()).digest('hex');
}

function maskEmail(email) {
  const [local, domain] = String(email || '').split('@');
  if (!domain) return email;
  return `${local.slice(0, Math.min(2, local.length))}***@${domain}`;
}

function maskPhone(phone) {
  const s = String(phone || '');
  if (s.length <= 5) return '***';
  return `${s.slice(0, 3)}****${s.slice(-4)}`;
}

function calculateShippingBdt(subtotalBdt, division = 'Dhaka') {
  if (subtotalBdt <= 0) return 0;
  if (subtotalBdt >= 15000) return 0;
  return division === 'Dhaka' ? 80 : 150;
}

function mapUserRow(u) {
  if (!u) return null;
  return {
    USER_ID: u.userId,
    FULL_NAME: u.fullName,
    EMAIL: u.email,
    PHONE: u.phone,
    EMAIL_VERIFIED: u.emailVerified,
    PHONE_VERIFIED: u.phoneVerified,
    COUNTRY_CODE: u.countryCode,
    ROLE: u.role,
    CREATED_AT: u.createdAt
  };
}

function mapProductRow(p) {
  return {
    PRODUCT_ID: p.productId,
    CATEGORY_ID: p.categoryId,
    SKU: p.sku,
    NAME: p.name,
    SLUG: p.slug,
    ARTISAN_NAME: p.artisanName,
    HERITAGE_ORIGIN: p.heritageOrigin,
    CRAFT_ERA: p.craftEra,
    STORY: p.story,
    MATERIAL: p.material,
    DIMENSIONS: p.dimensions,
    PRICE_BDT: p.priceBdt,
    COMPARE_AT_BDT: p.compareAtBdt,
    STOCK_QTY: p.stockQty,
    IMAGE_URL: p.imageUrl,
    GALLERY_JSON: p.galleryJson,
    IS_FEATURED: p.isFeatured,
    BD_ONLY_PURCHASE: p.bdOnlyPurchase,
    IS_ACTIVE: p.isActive,
    CREATED_AT: p.createdAt,
    CATEGORY_NAME: p.category?.name,
    CATEGORY_SLUG: p.category?.slug,
    CATEGORY_REGION: p.category?.originRegion
  };
}

function mapAddressRow(a) {
  if (!a) return null;
  return {
    ADDRESS_ID: a.addressId,
    USER_ID: a.userId,
    SESSION_TOKEN: a.sessionToken,
    RECIPIENT_NAME: a.recipientName,
    PHONE: a.phone,
    DIVISION: a.division,
    DISTRICT: a.district,
    POSTAL_CODE: a.postalCode,
    STREET_ADDRESS: a.streetAddress,
    COUNTRY_CODE: a.countryCode,
    IS_DEFAULT: a.isDefault,
    CREATED_AT: a.createdAt
  };
}

function createApp(prismaClient = new PrismaClient()) {
  const prisma = prismaClient;
  const app = express();

  app.use(
    cors({
      origin: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://localhost:3099')
        .split(',')
        .map((s) => s.trim()),
      credentials: true
    })
  );
  app.use(express.json({ limit: '1mb' }));

  async function createGuestSessionRow(req, res, initialCountryRaw) {
    const newToken = crypto.randomBytes(24).toString('hex');
    const initialCountry = String(initialCountryRaw || 'BD').trim().toUpperCase().slice(0, 2) || 'BD';
    const preset = REGION_PRESETS[initialCountry] || {
      ipRegion: `${initialCountry} International`,
      defaultCurrency: initialCountry === 'BD' ? 'BDT' : 'USD'
    };
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const created = await prisma.userSession.create({
      data: {
        sessionToken: newToken,
        countryCode: initialCountry,
        viewCurrency: preset.defaultCurrency,
        ipRegion: preset.ipRegion,
        userAgent: String(req.headers['user-agent'] || 'Unknown').slice(0, 290),
        lastActiveAt: new Date(),
        expiresAt
      }
    });
    res.setHeader(
      'Set-Cookie',
      `heritage_sid=${encodeURIComponent(newToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
    return created;
  }

  async function attachGuestRecordsToUser(userId, session) {
    await prisma.shoppingCart.updateMany({
      where: { sessionId: session.sessionId, status: 'ACTIVE', userId: null },
      data: { userId }
    });
    await prisma.userAddress.updateMany({
      where: { sessionToken: session.sessionToken, userId: null },
      data: { userId }
    });
    const guestOrders = await prisma.order.findMany({
      where: { sessionId: session.sessionId, userId: null },
      select: { orderId: true }
    });
    if (guestOrders.length > 0) {
      await prisma.order.updateMany({
        where: { sessionId: session.sessionId, userId: null },
        data: { userId }
      });
      await prisma.paymentTransaction.updateMany({
        where: { orderId: { in: guestOrders.map((o) => o.orderId) }, userId: null },
        data: { userId }
      });
    }
  }

  async function getOrCreateSession(req, res) {
    const cookies = parseCookies(req.headers.cookie);
    const headerToken = req.headers['x-session-token'];
    const token = (typeof headerToken === 'string' && headerToken.trim()) || cookies.heritage_sid || '';
    const requestedCountryHeader = req.headers['x-country-code'];
    const requestedCountryQuery = req.query.country;

    let session = token
      ? await prisma.userSession.findFirst({
          where: {
            sessionToken: token,
            isRevoked: 0,
            expiresAt: { gt: new Date() }
          }
        })
      : null;

    if (!session) {
      session = await createGuestSessionRow(req, res, requestedCountryHeader || requestedCountryQuery || 'BD');
    } else if (requestedCountryHeader) {
      const overrideCountry = String(requestedCountryHeader).trim().toUpperCase().slice(0, 2);
      if (overrideCountry && overrideCountry !== session.countryCode) {
        const preset = REGION_PRESETS[overrideCountry] || {
          ipRegion: `${overrideCountry} International`,
          defaultCurrency: overrideCountry === 'BD' ? 'BDT' : 'USD'
        };
        session = await prisma.userSession.update({
          where: { sessionId: session.sessionId },
          data: {
            countryCode: overrideCountry,
            ipRegion: preset.ipRegion,
            viewCurrency: preset.defaultCurrency,
            lastActiveAt: new Date()
          }
        });
      }
    } else {
      session = await prisma.userSession.update({
        where: { sessionId: session.sessionId },
        data: { lastActiveAt: new Date() }
      });
    }

    return session;
  }

  async function getActiveCart(session) {
    const cart = await prisma.shoppingCart.findFirst({
      where: session.userId
        ? { status: 'ACTIVE', OR: [{ userId: session.userId }, { sessionId: session.sessionId }] }
        : { status: 'ACTIVE', sessionId: session.sessionId },
      orderBy: { cartId: 'desc' },
      include: {
        items: {
          orderBy: { cartItemId: 'desc' },
          include: { product: true }
        }
      }
    });

    if (!cart) {
      return { cartId: null, items: [], itemCount: 0, subtotalBdt: 0 };
    }

    let itemCount = 0;
    let subtotalBdt = 0;
    const items = cart.items.map((ci) => {
      itemCount += ci.quantity;
      subtotalBdt += ci.quantity * ci.product.priceBdt;
      return {
        CART_ITEM_ID: ci.cartItemId,
        PRODUCT_ID: ci.productId,
        QUANTITY: ci.quantity,
        UNIT_PRICE_BDT: ci.unitPriceBdt,
        NAME: ci.product.name,
        SLUG: ci.product.slug,
        SKU: ci.product.sku,
        IMAGE_URL: ci.product.imageUrl,
        HERITAGE_ORIGIN: ci.product.heritageOrigin,
        STOCK_QTY: ci.product.stockQty,
        CURRENT_PRICE_BDT: ci.product.priceBdt
      };
    });

    return { cartId: cart.cartId, items, itemCount, subtotalBdt };
  }

  function ensureBdAccess(session, res, extraCountry = 'BD') {
    const effective = String(extraCountry || session.countryCode).trim().toUpperCase();
    if (session.countryCode !== 'BD' || effective !== 'BD') {
      res.status(403).json({
        error:
          'Worldwide visitors can explore the entire heritage showcase, while Add to Cart and Purchasing are exclusively enabled within Bangladesh (BD).',
        code: 'BD_ONLY_RESTRICTION',
        currentCountry: session.countryCode,
        requestedDeliveryCountry: effective,
        allowedCountry: 'BD'
      });
      return false;
    }
    return true;
  }

  async function buildSessionPayload(session) {
    const userRow = session.userId
      ? await prisma.appUser.findUnique({ where: { userId: session.userId } })
      : null;
    const cart = await getActiveCart(session);
    return {
      sessionToken: session.sessionToken,
      countryCode: session.countryCode,
      countryName: (REGION_PRESETS[session.countryCode] && REGION_PRESETS[session.countryCode].name) || session.countryCode,
      viewCurrency: session.viewCurrency,
      ipRegion: session.ipRegion,
      canPurchase: session.countryCode === 'BD',
      otpVerified: Boolean(session.otpVerified),
      emailVerified: Boolean(session.emailVerified || (userRow && userRow.emailVerified)),
      phoneVerified: Boolean(session.phoneVerified || (userRow && userRow.phoneVerified)),
      bdOnlyPolicy: {
        worldwideBrowse: true,
        cartAndPurchaseCountry: 'BD',
        currency: 'BDT'
      },
      user: mapUserRow(userRow),
      cartSummary: {
        itemCount: cart.itemCount,
        subtotalBdt: cart.subtotalBdt
      }
    };
  }

  const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      database: 'PostgreSQL + Prisma ORM',
      middleware: 'Express + Prisma REST API',
      policy: 'WORLDWIDE_BROWSE_BD_ONLY_PURCHASE'
    });
  });

  app.get('/api/session', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    res.json(await buildSessionPayload(session));
  }));

  app.post('/api/session/region', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const nextCountry = String(req.body?.countryCode || 'BD').trim().toUpperCase().slice(0, 2);
    if (!nextCountry) return res.status(400).json({ error: 'countryCode is required' });
    const preset = REGION_PRESETS[nextCountry] || {
      name: nextCountry,
      ipRegion: `${nextCountry} International`,
      defaultCurrency: nextCountry === 'BD' ? 'BDT' : 'USD'
    };
    const nextCurrency = String(req.body?.viewCurrency || preset.defaultCurrency).toUpperCase();
    const updated = await prisma.userSession.update({
      where: { sessionId: session.sessionId },
      data: {
        countryCode: nextCountry,
        viewCurrency: nextCurrency,
        ipRegion: preset.ipRegion
      }
    });
    res.json(await buildSessionPayload(updated));
  }));

  app.post('/api/auth/otp/request', asyncRoute(async (req, res) => {
    let session = await getOrCreateSession(req, res);
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const requestedCountry = String(body.countryCode || session.countryCode || 'BD')
      .trim()
      .toUpperCase()
      .slice(0, 2);
    const rawPhone = String(body.phone || '').trim();
    const phone = normalizeAnyPhone(rawPhone, requestedCountry);
    const existingUser = isValidEmail(email) ? await prisma.appUser.findUnique({ where: { email } }) : null;
    const fullName = String(body.fullName || (existingUser && existingUser.fullName) || '').trim();

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (!isValidOtpPhone(rawPhone, requestedCountry)) {
      return res.status(400).json({
        error:
          requestedCountry === 'BD'
            ? 'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).'
            : 'Please enter a valid phone number (e.g. 017XXXXXXXX or +14155550199).'
      });
    }
    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (min 2 characters).' });
    }

    if (requestedCountry && requestedCountry !== session.countryCode) {
      const preset = REGION_PRESETS[requestedCountry] || {
        ipRegion: `${requestedCountry} International`,
        defaultCurrency: requestedCountry === 'BD' ? 'BDT' : 'USD'
      };
      session = await prisma.userSession.update({
        where: { sessionId: session.sessionId },
        data: {
          countryCode: requestedCountry,
          viewCurrency: preset.defaultCurrency,
          ipRegion: preset.ipRegion
        }
      });
    }

    await prisma.otpVerification.updateMany({
      where: { sessionId: session.sessionId, status: 'PENDING' },
      data: { status: 'SUPERSEDED' }
    });

    const emailOtp = generateSixDigitOtp();
    const phoneOtp = generateSixDigitOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const inserted = await prisma.otpVerification.create({
      data: {
        sessionId: session.sessionId,
        userId: existingUser ? existingUser.userId : null,
        fullName,
        email,
        phone,
        emailOtpHash: hashOtp(emailOtp),
        phoneOtpHash: hashOtp(phoneOtp),
        expiresAt
      }
    });

    if (process.env.NODE_ENV !== 'test') {
      console.log(`[OTP DISPATCH] Email -> ${email}: ${emailOtp} | Phone -> ${phone}: ${phoneOtp}`);
    }

    const exposePreview = process.env.OTP_EXPOSE_PREVIEW !== 'false';
    res.json({
      challengeId: inserted.otpId,
      email,
      phone,
      maskedEmail: maskEmail(email),
      maskedPhone: maskPhone(phone),
      expiresInSeconds: 600,
      channelStatus: { emailVerified: false, phoneVerified: false },
      ...(exposePreview ? { devOtpPreview: { emailOtp, phoneOtp } } : {}),
      message: '6-digit verification OTPs sent to your email and phone number.'
    });
  }));

  app.post('/api/auth/otp/verify', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const body = req.body || {};
    const challengeId = Number(body.challengeId);
    const emailOtpInput = String(body.emailOtp || '').trim();
    const phoneOtpInput = String(body.phoneOtp || '').trim();

    if (!challengeId) {
      return res.status(400).json({ error: 'OTP challengeId is required.' });
    }
    if (!emailOtpInput && !phoneOtpInput) {
      return res.status(400).json({ error: 'Please enter the Email OTP and Phone OTP.' });
    }

    const challenge = await prisma.otpVerification.findFirst({
      where: { otpId: challengeId, sessionId: session.sessionId }
    });

    if (!challenge || challenge.status !== 'PENDING') {
      return res.status(400).json({ error: 'OTP challenge is no longer active. Please request a new OTP.' });
    }
    if (challenge.expiresAt.getTime() <= Date.now()) {
      await prisma.otpVerification.update({
        where: { otpId: challenge.otpId },
        data: { status: 'EXPIRED' }
      });
      return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
    }
    if (challenge.attempts >= challenge.maxAttempts) {
      await prisma.otpVerification.update({
        where: { otpId: challenge.otpId },
        data: { status: 'EXPIRED' }
      });
      return res.status(429).json({ error: 'Too many failed OTP attempts. Please request a new OTP.' });
    }

    let nextEmailVerified = Boolean(challenge.emailVerified);
    let nextPhoneVerified = Boolean(challenge.phoneVerified);
    const errors = [];

    if (!nextEmailVerified) {
      if (!emailOtpInput) {
        errors.push('Email OTP is required');
      } else if (hashOtp(emailOtpInput) === challenge.emailOtpHash) {
        nextEmailVerified = true;
      } else {
        errors.push('Invalid Email OTP');
      }
    }

    if (!nextPhoneVerified) {
      if (!phoneOtpInput) {
        errors.push('Phone OTP is required');
      } else if (hashOtp(phoneOtpInput) === challenge.phoneOtpHash) {
        nextPhoneVerified = true;
      } else {
        errors.push('Invalid Phone OTP');
      }
    }

    if (errors.length > 0) {
      const nextAttempts = challenge.attempts + 1;
      const nextStatus = nextAttempts >= challenge.maxAttempts ? 'EXPIRED' : 'PENDING';
      await prisma.otpVerification.update({
        where: { otpId: challenge.otpId },
        data: {
          emailVerified: nextEmailVerified ? 1 : 0,
          phoneVerified: nextPhoneVerified ? 1 : 0,
          attempts: nextAttempts,
          status: nextStatus
        }
      });
      return res.status(400).json({
        error: `${errors.join(' & ')}.`,
        channelStatus: { emailVerified: nextEmailVerified, phoneVerified: nextPhoneVerified },
        attemptsRemaining: Math.max(0, challenge.maxAttempts - nextAttempts)
      });
    }

    if (!nextEmailVerified || !nextPhoneVerified) {
      await prisma.otpVerification.update({
        where: { otpId: challenge.otpId },
        data: {
          emailVerified: nextEmailVerified ? 1 : 0,
          phoneVerified: nextPhoneVerified ? 1 : 0
        }
      });
      return res.json({
        verificationComplete: false,
        channelStatus: { emailVerified: nextEmailVerified, phoneVerified: nextPhoneVerified },
        message: 'Partial verification saved. Please verify both Email and Phone OTPs.'
      });
    }

    const now = new Date();
    let user = await prisma.appUser.findUnique({ where: { email: challenge.email } });
    if (!user) {
      user = await prisma.appUser.create({
        data: {
          fullName: challenge.fullName,
          email: challenge.email,
          phone: challenge.phone,
          emailVerified: 1,
          phoneVerified: 1,
          emailVerifiedAt: now,
          phoneVerifiedAt: now,
          passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
          countryCode: session.countryCode || 'BD',
          role: 'CUSTOMER'
        }
      });
    } else {
      user = await prisma.appUser.update({
        where: { userId: user.userId },
        data: {
          fullName: challenge.fullName || user.fullName,
          phone: challenge.phone,
          emailVerified: 1,
          phoneVerified: 1,
          emailVerifiedAt: user.emailVerifiedAt || now,
          phoneVerifiedAt: now
        }
      });
    }

    await prisma.otpVerification.update({
      where: { otpId: challenge.otpId },
      data: {
        userId: user.userId,
        emailVerified: 1,
        phoneVerified: 1,
        status: 'VERIFIED',
        verifiedAt: now
      }
    });

    const updatedSession = await prisma.userSession.update({
      where: { sessionId: session.sessionId },
      data: {
        userId: user.userId,
        otpVerified: 1,
        emailVerified: 1,
        phoneVerified: 1,
        otpVerifiedAt: now,
        loginAt: now,
        lastActiveAt: now
      }
    });

    await attachGuestRecordsToUser(user.userId, updatedSession);
    res.json({
      verificationComplete: true,
      channelStatus: { emailVerified: true, phoneVerified: true },
      ...(await buildSessionPayload(updatedSession))
    });
  }));

  app.post('/api/auth/register', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const body = req.body || {};
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = normalizeBdPhone(body.phone || '');
    const password = String(body.password || '');

    if (!fullName || !email || password.length < 6) {
      return res.status(400).json({ error: 'Full name, valid email, and password (min 6 chars) are required.' });
    }
    if (phone && !isValidBdPhone(phone)) {
      return res.status(400).json({ error: 'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).' });
    }
    const existing = await prisma.appUser.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await prisma.appUser.create({
      data: {
        fullName,
        email,
        phone: phone || null,
        passwordHash: hashPassword(password),
        countryCode: 'BD',
        role: 'CUSTOMER'
      }
    });

    const now = new Date();
    const updatedSession = await prisma.userSession.update({
      where: { sessionId: session.sessionId },
      data: { userId: user.userId, loginAt: now, lastActiveAt: now }
    });
    await attachGuestRecordsToUser(user.userId, updatedSession);
    res.status(201).json(await buildSessionPayload(updatedSession));
  }));

  app.post('/api/auth/login', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    const user = await prisma.appUser.findFirst({ where: { email, isActive: 1 } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const now = new Date();
    const updatedSession = await prisma.userSession.update({
      where: { sessionId: session.sessionId },
      data: { userId: user.userId, loginAt: now, lastActiveAt: now }
    });
    await attachGuestRecordsToUser(user.userId, updatedSession);
    res.json(await buildSessionPayload(updatedSession));
  }));

  app.post('/api/auth/logout', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    await prisma.userSession.update({
      where: { sessionId: session.sessionId },
      data: { isRevoked: 1 }
    });
    const freshSession = await createGuestSessionRow(req, res, session.countryCode);
    res.json(await buildSessionPayload(freshSession));
  }));

  app.get('/api/categories', asyncRoute(async (req, res) => {
    await getOrCreateSession(req, res);
    const categories = await prisma.productCategory.findMany({
      where: { isActive: 1 },
      orderBy: [{ displayOrder: 'asc' }, { categoryId: 'asc' }],
      include: {
        _count: { select: { products: { where: { isActive: 1 } } } }
      }
    });

    res.json({
      categories: categories.map((c) => ({
        CATEGORY_ID: c.categoryId,
        NAME: c.name,
        SLUG: c.slug,
        ORIGIN_REGION: c.originRegion,
        DESCRIPTION: c.description,
        IMAGE_URL: c.imageUrl,
        DISPLAY_ORDER: c.displayOrder,
        IS_ACTIVE: c.isActive,
        CREATED_AT: c.createdAt,
        PRODUCT_COUNT: c._count.products
      }))
    });
  }));

  app.get('/api/products', asyncRoute(async (req, res) => {
    await getOrCreateSession(req, res);
    const categorySlug = req.query.category;
    const q = String(req.query.q || '').trim();
    const featured = req.query.featured;

    const where = {
      isActive: 1,
      ...(categorySlug && categorySlug !== 'all' ? { category: { slug: String(categorySlug) } } : {}),
      ...(featured === '1' ? { isFeatured: 1 } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { artisanName: { contains: q, mode: 'insensitive' } },
              { heritageOrigin: { contains: q, mode: 'insensitive' } },
              { story: { contains: q, mode: 'insensitive' } },
              { category: { name: { contains: q, mode: 'insensitive' } } }
            ]
          }
        : {})
    };

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ isFeatured: 'desc' }, { productId: 'asc' }]
    });

    res.json({ products: products.map(mapProductRow) });
  }));

  app.get('/api/products/:slug', asyncRoute(async (req, res) => {
    await getOrCreateSession(req, res);
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, isActive: 1 },
      include: { category: true }
    });
    if (!product) {
      return res.status(404).json({ error: 'Heritage piece not found.' });
    }
    res.json({ product: mapProductRow(product) });
  }));

  app.get('/api/cart', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const cart = await getActiveCart(session);
    res.json({
      ...cart,
      canPurchase: session.countryCode === 'BD',
      countryCode: session.countryCode,
      shippingEstimateInsideDhaka: calculateShippingBdt(cart.subtotalBdt, 'Dhaka'),
      shippingEstimateOutsideDhaka: calculateShippingBdt(cart.subtotalBdt, 'Chattogram')
    });
  }));

  app.post('/api/cart/items', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const body = req.body || {};
    if (!ensureBdAccess(session, res, body.countryCode || 'BD')) return;

    const productId = Number(body.productId);
    const quantity = Math.max(1, Math.min(20, Number(body.quantity || 1)));
    const product = await prisma.product.findFirst({ where: { productId, isActive: 1 } });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    if (product.stockQty < 1) return res.status(409).json({ error: 'This heritage piece is currently sold out.' });

    let cart = await prisma.shoppingCart.findFirst({
      where: session.userId
        ? { status: 'ACTIVE', OR: [{ userId: session.userId }, { sessionId: session.sessionId }] }
        : { status: 'ACTIVE', sessionId: session.sessionId },
      orderBy: { cartId: 'desc' }
    });

    if (!cart) {
      cart = await prisma.shoppingCart.create({
        data: {
          userId: session.userId || null,
          sessionId: session.sessionId,
          countryCode: 'BD',
          status: 'ACTIVE'
        }
      });
    }

    const existingItem = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.cartId, productId: product.productId } }
    });

    const nextQty = (existingItem ? existingItem.quantity : 0) + quantity;
    if (nextQty > product.stockQty) {
      return res.status(409).json({
        error: `Only ${product.stockQty} authentic piece(s) remaining in our Dhaka atelier.`
      });
    }

    if (existingItem) {
      await prisma.cartItem.update({
        where: { cartItemId: existingItem.cartItemId },
        data: { quantity: nextQty, unitPriceBdt: product.priceBdt }
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.cartId,
          productId: product.productId,
          quantity,
          unitPriceBdt: product.priceBdt
        }
      });
    }

    await prisma.shoppingCart.update({
      where: { cartId: cart.cartId },
      data: { updatedAt: new Date() }
    });

    res.json({
      message: `${product.name} added to your Bangladesh cart.`,
      cart: await getActiveCart(session)
    });
  }));

  app.patch('/api/cart/items/:id', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    if (!ensureBdAccess(session, res)) return;
    const itemId = Number(req.params.id);
    const quantity = Number(req.body?.quantity);
    const activeCart = await getActiveCart(session);
    const item = activeCart.items.find((i) => i.CART_ITEM_ID === itemId);
    if (!item) return res.status(404).json({ error: 'Cart item not found.' });

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { cartItemId: itemId } });
    } else {
      if (quantity > item.STOCK_QTY) {
        return res.status(409).json({ error: `Only ${item.STOCK_QTY} unit(s) available.` });
      }
      await prisma.cartItem.update({
        where: { cartItemId: itemId },
        data: { quantity }
      });
    }
    res.json({ cart: await getActiveCart(session) });
  }));

  app.delete('/api/cart/items/:id', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    if (!ensureBdAccess(session, res)) return;
    const itemId = Number(req.params.id);
    const activeCart = await getActiveCart(session);
    const item = activeCart.items.find((i) => i.CART_ITEM_ID === itemId);
    if (!item) return res.status(404).json({ error: 'Cart item not found.' });
    await prisma.cartItem.delete({ where: { cartItemId: itemId } });
    res.json({ cart: await getActiveCart(session) });
  }));

  app.get('/api/addresses', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const addresses = await prisma.userAddress.findMany({
      where: session.userId
        ? { OR: [{ userId: session.userId }, { sessionToken: session.sessionToken }] }
        : { sessionToken: session.sessionToken },
      orderBy: [{ isDefault: 'desc' }, { addressId: 'desc' }]
    });
    res.json({ addresses: addresses.map(mapAddressRow) });
  }));

  app.post('/api/addresses', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const body = req.body || {};
    const countryCode = String(body.countryCode || 'BD').trim().toUpperCase();
    if (!ensureBdAccess(session, res, countryCode)) return;

    const recipientName = String(body.recipientName || '').trim();
    const phone = normalizeBdPhone(body.phone);
    const division = String(body.division || '').trim();
    const district = String(body.district || '').trim();
    const postalCode = String(body.postalCode || '').trim();
    const streetAddress = String(body.streetAddress || '').trim();

    if (!recipientName || !district || !streetAddress) {
      return res.status(400).json({ error: 'Recipient name, district, and street address are required.' });
    }
    if (!BD_DIVISIONS.has(division)) {
      return res.status(400).json({ error: 'Please select a valid Bangladesh division.' });
    }
    if (!isValidBdPhone(phone)) {
      return res.status(400).json({ error: 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).' });
    }
    if (!/^\d{4}$/.test(postalCode)) {
      return res.status(400).json({ error: 'Bangladesh postal codes must be 4 digits (e.g. 1212).' });
    }

    const addr = await prisma.userAddress.create({
      data: {
        userId: session.userId || null,
        sessionToken: session.sessionToken,
        recipientName,
        phone,
        division,
        district,
        postalCode,
        streetAddress,
        countryCode: 'BD',
        isDefault: 1
      }
    });
    res.status(201).json({ address: mapAddressRow(addr) });
  }));

  app.post('/api/checkout', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const body = req.body || {};
    const deliveryCountry = String(body.deliveryCountryCode || 'BD').trim().toUpperCase();
    if (!ensureBdAccess(session, res, deliveryCountry)) return;

    const cart = await getActiveCart(session);
    if (!cart.cartId || cart.items.length === 0) {
      return res.status(400).json({ error: 'Your Bangladesh shopping cart is empty.' });
    }

    const paymentMethod = String(body.paymentMethod || '').trim().toUpperCase();
    const providerMeta = PAYMENT_PROVIDERS[paymentMethod];
    if (!providerMeta) {
      return res.status(400).json({
        error: 'Select a supported Bangladesh payment method (bKash, Nagad, Rocket, BD Card, or COD).'
      });
    }

    const payerPhone = body.payerPhone ? normalizeBdPhone(body.payerPhone) : null;
    if (['BKASH', 'NAGAD', 'ROCKET'].includes(paymentMethod) && !isValidBdPhone(payerPhone)) {
      return res.status(400).json({ error: `Enter a valid Bangladesh wallet number for ${paymentMethod}.` });
    }

    let addressRow = null;
    if (body.addressId) {
      addressRow = await prisma.userAddress.findUnique({ where: { addressId: Number(body.addressId) } });
      if (!addressRow || addressRow.countryCode !== 'BD') {
        return res.status(400).json({ error: 'Selected Bangladesh delivery address not found.' });
      }
    } else {
      const addr = body.address || {};
      const addrCountry = String(addr.countryCode || deliveryCountry || 'BD').trim().toUpperCase();
      if (addrCountry !== 'BD') {
        return res.status(403).json({
          error: 'Shipping outside Bangladesh is not supported. Only Bangladesh (BD) addresses are permitted.',
          code: 'BD_ONLY_RESTRICTION'
        });
      }
      const recipientName = String(addr.recipientName || '').trim();
      const phone = normalizeBdPhone(addr.phone);
      const division = String(addr.division || '').trim();
      const district = String(addr.district || '').trim();
      const postalCode = String(addr.postalCode || '').trim();
      const streetAddress = String(addr.streetAddress || '').trim();

      if (!recipientName || !district || !streetAddress) {
        return res.status(400).json({ error: 'Complete recipient name, district, and street address.' });
      }
      if (!BD_DIVISIONS.has(division)) {
        return res.status(400).json({ error: 'Select one of the 8 Bangladesh divisions.' });
      }
      if (!isValidBdPhone(phone)) {
        return res.status(400).json({ error: 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).' });
      }
      if (!/^\d{4}$/.test(postalCode)) {
        return res.status(400).json({ error: 'Enter a 4-digit Bangladesh postal code.' });
      }

      addressRow = await prisma.userAddress.create({
        data: {
          userId: session.userId || null,
          sessionToken: session.sessionToken,
          recipientName,
          phone,
          division,
          district,
          postalCode,
          streetAddress,
          countryCode: 'BD',
          isDefault: 1
        }
      });
    }

    const zonePolicy = await prisma.deliveryZonePolicy.findUnique({
      where: { division_district: { division: addressRow.division, district: addressRow.district } },
      include: { courier: true }
    });
    if (zonePolicy && !zonePolicy.isActive) {
      return res.status(400).json({
        error: `Delivery to ${addressRow.district}, ${addressRow.division} is currently inactive by admin delivery policy.`
      });
    }

    const addressSnapshot = mapAddressRow(addressRow);
    const subtotalBdt = cart.subtotalBdt;
    const shippingFeeBdt = zonePolicy
      ? (zonePolicy.freeOverBdt && subtotalBdt >= zonePolicy.freeOverBdt ? 0 : Number(zonePolicy.deliveryChargeBdt || 0))
      : calculateShippingBdt(subtotalBdt, addressRow.division);
    const totalBdt = subtotalBdt + shippingFeeBdt;
    const orderNumber = `HRT-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
    const gatewayRef = `${providerMeta.prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    try {
      const txResult = await prisma.$transaction(async (tx) => {
        for (const item of cart.items) {
          const updated = await tx.product.updateMany({
            where: { productId: item.PRODUCT_ID, stockQty: { gte: item.QUANTITY } },
            data: { stockQty: { decrement: item.QUANTITY } }
          });
          if (updated.count === 0) {
            throw new Error(`Insufficient stock for ${item.NAME}`);
          }
        }

        const order = await tx.order.create({
          data: {
            orderNumber,
            userId: session.userId || null,
            sessionId: session.sessionId,
            addressId: addressRow.addressId,
            shippingSnapshotJson: JSON.stringify(addressSnapshot),
            deliveryCountryCode: 'BD',
            subtotalBdt,
            shippingFeeBdt,
            totalBdt,
            currency: 'BDT',
            orderStatus: 'CONFIRMED',
            notes: String(body.notes || '').slice(0, 400) || null
          }
        });

        const items = [];
        for (const item of cart.items) {
          const oi = await tx.orderItem.create({
            data: {
              orderId: order.orderId,
              productId: item.PRODUCT_ID,
              productName: item.NAME,
              sku: item.SKU,
              quantity: item.QUANTITY,
              unitPriceBdt: item.CURRENT_PRICE_BDT,
              lineTotalBdt: item.QUANTITY * item.CURRENT_PRICE_BDT
            }
          });
          items.push(oi);
        }

        const transaction = await tx.paymentTransaction.create({
          data: {
            orderId: order.orderId,
            userId: session.userId || null,
            paymentMethod,
            gatewayProvider: providerMeta.provider,
            gatewayRef,
            amountBdt: totalBdt,
            currency: 'BDT',
            paymentStatus: providerMeta.status,
            payerPhone: payerPhone || addressRow.phone,
            paidAt: providerMeta.status === 'PAID' ? new Date() : null
          }
        });

        await tx.shoppingCart.update({
          where: { cartId: cart.cartId },
          data: { status: 'CONVERTED' }
        });

        return { order, items, transaction };
      });

      res.status(201).json({
        message: 'Order confirmed for Bangladesh delivery.',
        order: {
          ORDER_ID: txResult.order.orderId,
          ORDER_NUMBER: txResult.order.orderNumber,
          USER_ID: txResult.order.userId,
          DELIVERY_COUNTRY_CODE: txResult.order.deliveryCountryCode,
          SUBTOTAL_BDT: txResult.order.subtotalBdt,
          SHIPPING_FEE_BDT: txResult.order.shippingFeeBdt,
          TOTAL_BDT: txResult.order.totalBdt,
          CURRENCY: txResult.order.currency,
          ORDER_STATUS: txResult.order.orderStatus,
          CREATED_AT: txResult.order.createdAt
        },
        items: txResult.items.map((it) => ({
          ORDER_ITEM_ID: it.orderItemId,
          PRODUCT_ID: it.productId,
          PRODUCT_NAME: it.productName,
          SKU: it.sku,
          QUANTITY: it.quantity,
          UNIT_PRICE_BDT: it.unitPriceBdt,
          LINE_TOTAL_BDT: it.lineTotalBdt
        })),
        transaction: {
          TRANSACTION_ID: txResult.transaction.transactionId,
          ORDER_ID: txResult.transaction.orderId,
          PAYMENT_METHOD: txResult.transaction.paymentMethod,
          GATEWAY_PROVIDER: txResult.transaction.gatewayProvider,
          GATEWAY_REF: txResult.transaction.gatewayRef,
          AMOUNT_BDT: txResult.transaction.amountBdt,
          CURRENCY: txResult.transaction.currency,
          PAYMENT_STATUS: txResult.transaction.paymentStatus,
          PAID_AT: txResult.transaction.paidAt
        }
      });
    } catch (err) {
      res.status(409).json({ error: err.message || 'Checkout could not be completed.' });
    }
  }));

  app.get('/api/orders', asyncRoute(async (req, res) => {
    const session = await getOrCreateSession(req, res);
    const orders = await prisma.order.findMany({
      where: session.userId
        ? { OR: [{ userId: session.userId }, { sessionId: session.sessionId }] }
        : { sessionId: session.sessionId },
      orderBy: { orderId: 'desc' },
      include: { items: true, payments: true }
    });

    res.json({
      orders: orders.map((o) => {
        const pt = o.payments[0];
        return {
          ORDER_ID: o.orderId,
          ORDER_NUMBER: o.orderNumber,
          USER_ID: o.userId,
          DELIVERY_COUNTRY_CODE: o.deliveryCountryCode,
          SUBTOTAL_BDT: o.subtotalBdt,
          SHIPPING_FEE_BDT: o.shippingFeeBdt,
          TOTAL_BDT: o.totalBdt,
          CURRENCY: o.currency,
          ORDER_STATUS: o.orderStatus,
          CREATED_AT: o.createdAt,
          PAYMENT_METHOD: pt?.paymentMethod,
          GATEWAY_PROVIDER: pt?.gatewayProvider,
          GATEWAY_REF: pt?.gatewayRef,
          PAYMENT_STATUS: pt?.paymentStatus,
          shippingAddress: JSON.parse(o.shippingSnapshotJson),
          items: o.items.map((it) => ({
            ORDER_ITEM_ID: it.orderItemId,
            PRODUCT_ID: it.productId,
            PRODUCT_NAME: it.productName,
            SKU: it.sku,
            QUANTITY: it.quantity,
            UNIT_PRICE_BDT: it.unitPriceBdt,
            LINE_TOTAL_BDT: it.lineTotalBdt
          }))
        };
      })
    });
  }));

  function mapCourierRow(c) {
    return {
      COURIER_ID: c.courierId,
      NAME: c.name,
      CODE: c.code,
      BASE_CHARGE_BDT: c.baseChargeBdt,
      SUPPORTS_COD: c.supportsCod,
      IS_ACTIVE: c.isActive,
      CREATED_AT: c.createdAt,
      UPDATED_AT: c.updatedAt
    };
  }

  function mapZoneRow(z) {
    return {
      ZONE_ID: z.zoneId,
      DIVISION: z.division,
      DISTRICT: z.district,
      POSTAL_CODE: z.postalCode,
      COURIER_ID: z.courierId,
      COURIER_NAME: z.courier?.name || null,
      COURIER_CODE: z.courier?.code || null,
      COURIER_ACTIVE: z.courier?.isActive ?? 1,
      DELIVERY_CHARGE_BDT: z.deliveryChargeBdt,
      FREE_OVER_BDT: z.freeOverBdt,
      POLICY_NOTE: z.policyNote,
      IS_ACTIVE: z.isActive,
      UPDATED_AT: z.updatedAt
    };
  }

  app.get('/api/delivery-zones', asyncRoute(async (_req, res) => {
    const [zones, couriers] = await Promise.all([
      prisma.deliveryZonePolicy.findMany({
        include: { courier: true },
        orderBy: [{ division: 'asc' }, { district: 'asc' }]
      }),
      prisma.courierService.findMany({
        where: { isActive: 1 },
        orderBy: [{ baseChargeBdt: 'asc' }, { name: 'asc' }]
      })
    ]);
    res.json({ zones: zones.map(mapZoneRow), couriers: couriers.map(mapCourierRow) });
  }));

  app.get('/api/admin/products', asyncRoute(async (_req, res) => {
    const products = await prisma.product.findMany({
      include: { category: true },
      orderBy: { productId: 'desc' }
    });
    res.json({ products: products.map(mapProductRow) });
  }));

  app.post('/api/admin/products', asyncRoute(async (req, res) => {
    const body = req.body || {};
    const categoryId = Number(body.categoryId);
    const name = String(body.name || '').trim();
    const priceBdt = Number(body.priceBdt);
    if (!categoryId || !name || !Number.isFinite(priceBdt) || priceBdt < 0) {
      return res.status(400).json({ error: 'Category, product name, and valid price (BDT) are required.' });
    }
    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product';
    const imageUrl = String(body.imageUrl || '/images/jamdani-saree.jpg').trim();
    const created = await prisma.product.create({
      data: {
        categoryId,
        sku: String(body.sku || `HRT-ADM-${crypto.randomInt(1000, 9999)}`).trim().toUpperCase(),
        name,
        slug: String(body.slug || `${baseSlug}-${crypto.randomInt(100, 999)}`).trim(),
        artisanName: String(body.artisanName || 'Shammii Heritage Guild').trim(),
        heritageOrigin: String(body.heritageOrigin || 'Dhaka, Bangladesh').trim(),
        craftEra: String(body.craftEra || 'Curated Archive').trim(),
        story: String(body.story || `${name} curated for SHAMMII'S ARCHIVE.`).trim(),
        material: String(body.material || 'Natural authentic craft / agro grade').trim(),
        dimensions: String(body.dimensions || 'Standard unit').trim(),
        priceBdt,
        compareAtBdt: body.compareAtBdt ? Number(body.compareAtBdt) : null,
        stockQty: Math.max(0, Number(body.stockQty ?? 10)),
        imageUrl,
        galleryJson: JSON.stringify([imageUrl]),
        isFeatured: body.isFeatured ? 1 : 0,
        bdOnlyPurchase: 1,
        isActive: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
      },
      include: { category: true }
    });
    res.status(201).json({ product: mapProductRow(created) });
  }));

  app.patch('/api/admin/products/:id', asyncRoute(async (req, res) => {
    const productId = Number(req.params.id);
    const existing = await prisma.product.findUnique({ where: { productId } });
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    const body = req.body || {};
    const updated = await prisma.product.update({
      where: { productId },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.categoryId !== undefined ? { categoryId: Number(body.categoryId) } : {}),
        ...(body.priceBdt !== undefined ? { priceBdt: Number(body.priceBdt) } : {}),
        ...(body.compareAtBdt !== undefined ? { compareAtBdt: body.compareAtBdt ? Number(body.compareAtBdt) : null } : {}),
        ...(body.stockQty !== undefined ? { stockQty: Math.max(0, Number(body.stockQty)) } : {}),
        ...(body.heritageOrigin !== undefined ? { heritageOrigin: String(body.heritageOrigin).trim() } : {}),
        ...(body.artisanName !== undefined ? { artisanName: String(body.artisanName).trim() } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: String(body.imageUrl).trim() } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive ? 1 : 0 } : {})
      },
      include: { category: true }
    });
    res.json({ product: mapProductRow(updated) });
  }));

  app.delete('/api/admin/products/:id', asyncRoute(async (req, res) => {
    const productId = Number(req.params.id);
    const existing = await prisma.product.findUnique({ where: { productId } });
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    await prisma.cartItem.deleteMany({ where: { productId } });
    const orderRefs = await prisma.orderItem.count({ where: { productId } });
    if (orderRefs > 0) {
      await prisma.product.update({ where: { productId }, data: { isActive: 0 } });
      return res.json({
        deleted: false,
        archived: true,
        message: `${existing.name} has existing order history, so it was marked Inactive.`
      });
    }
    await prisma.product.delete({ where: { productId } });
    res.json({ deleted: true, productId, message: `${existing.name} deleted.` });
  }));

  app.get('/api/admin/couriers', asyncRoute(async (_req, res) => {
    const couriers = await prisma.courierService.findMany({ orderBy: { courierId: 'asc' } });
    res.json({ couriers: couriers.map(mapCourierRow) });
  }));

  app.post('/api/admin/couriers', asyncRoute(async (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Courier service name is required.' });
    const code = String(body.code || name.toUpperCase().replace(/[^A-Z0-9]+/g, '_')).trim();
    const dup = await prisma.courierService.findFirst({ where: { OR: [{ name }, { code }] } });
    if (dup) return res.status(409).json({ error: 'Courier service name or code already exists.' });
    const created = await prisma.courierService.create({
      data: {
        name,
        code,
        baseChargeBdt: Math.max(0, Number(body.baseChargeBdt ?? 120)),
        supportsCod: body.supportsCod === undefined ? 1 : body.supportsCod ? 1 : 0,
        isActive: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
      }
    });
    res.status(201).json({ courier: mapCourierRow(created) });
  }));

  app.patch('/api/admin/couriers/:id', asyncRoute(async (req, res) => {
    const courierId = Number(req.params.id);
    const existing = await prisma.courierService.findUnique({ where: { courierId } });
    if (!existing) return res.status(404).json({ error: 'Courier not found.' });
    const body = req.body || {};
    const updated = await prisma.courierService.update({
      where: { courierId },
      data: {
        ...(body.name !== undefined ? { name: String(body.name).trim() } : {}),
        ...(body.baseChargeBdt !== undefined ? { baseChargeBdt: Math.max(0, Number(body.baseChargeBdt)) } : {}),
        ...(body.supportsCod !== undefined ? { supportsCod: body.supportsCod ? 1 : 0 } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive ? 1 : 0 } : {})
      }
    });
    res.json({ courier: mapCourierRow(updated) });
  }));

  app.delete('/api/admin/couriers/:id', asyncRoute(async (req, res) => {
    const courierId = Number(req.params.id);
    await prisma.courierService.delete({ where: { courierId } });
    res.json({ deleted: true, courierId });
  }));

  app.get('/api/admin/zones', asyncRoute(async (_req, res) => {
    const zones = await prisma.deliveryZonePolicy.findMany({
      include: { courier: true },
      orderBy: [{ division: 'asc' }, { district: 'asc' }]
    });
    res.json({ zones: zones.map(mapZoneRow) });
  }));

  app.post('/api/admin/zones', asyncRoute(async (req, res) => {
    const body = req.body || {};
    const division = String(body.division || '').trim();
    const district = String(body.district || '').trim();
    const postalCode = String(body.postalCode || '').trim();
    if (!BD_DIVISIONS.has(division) || !district || !/^\d{4}$/.test(postalCode)) {
      return res.status(400).json({ error: 'Valid Bangladesh division, district, and 4-digit postal code are required.' });
    }
    const zone = await prisma.deliveryZonePolicy.upsert({
      where: { division_district: { division, district } },
      update: {
        postalCode,
        courierId: body.courierId ? Number(body.courierId) : null,
        deliveryChargeBdt: Math.max(0, Number(body.deliveryChargeBdt ?? 120)),
        freeOverBdt: body.freeOverBdt ? Number(body.freeOverBdt) : null,
        policyNote: String(body.policyNote || '').trim() || null,
        isActive: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
      },
      create: {
        division,
        district,
        postalCode,
        courierId: body.courierId ? Number(body.courierId) : null,
        deliveryChargeBdt: Math.max(0, Number(body.deliveryChargeBdt ?? 120)),
        freeOverBdt: body.freeOverBdt ? Number(body.freeOverBdt) : null,
        policyNote: String(body.policyNote || '').trim() || null,
        isActive: body.isActive === undefined ? 1 : body.isActive ? 1 : 0
      },
      include: { courier: true }
    });
    res.json({ zone: mapZoneRow(zone) });
  }));

  app.patch('/api/admin/zones/bulk-division', asyncRoute(async (req, res) => {
    const body = req.body || {};
    const division = String(body.division || '').trim();
    if (!BD_DIVISIONS.has(division)) return res.status(400).json({ error: 'Valid Bangladesh division is required.' });
    await prisma.deliveryZonePolicy.updateMany({
      where: { division },
      data: {
        ...(body.isActive !== undefined ? { isActive: body.isActive ? 1 : 0 } : {}),
        ...(body.courierId !== undefined ? { courierId: body.courierId ? Number(body.courierId) : null } : {}),
        ...(body.deliveryChargeBdt !== undefined ? { deliveryChargeBdt: Math.max(0, Number(body.deliveryChargeBdt)) } : {})
      }
    });
    const zones = await prisma.deliveryZonePolicy.findMany({
      where: { division },
      include: { courier: true },
      orderBy: { district: 'asc' }
    });
    res.json({ zones: zones.map(mapZoneRow) });
  }));

  app.patch('/api/admin/zones/:id', asyncRoute(async (req, res) => {
    const zoneId = Number(req.params.id);
    const existing = await prisma.deliveryZonePolicy.findUnique({ where: { zoneId } });
    if (!existing) return res.status(404).json({ error: 'Delivery zone not found.' });
    const body = req.body || {};
    const postalCode = body.postalCode !== undefined ? String(body.postalCode).trim() : existing.postalCode;
    if (!/^\d{4}$/.test(postalCode)) return res.status(400).json({ error: 'Postal code must be 4 digits.' });
    const updated = await prisma.deliveryZonePolicy.update({
      where: { zoneId },
      data: {
        postalCode,
        ...(body.courierId !== undefined ? { courierId: body.courierId ? Number(body.courierId) : null } : {}),
        ...(body.deliveryChargeBdt !== undefined ? { deliveryChargeBdt: Math.max(0, Number(body.deliveryChargeBdt)) } : {}),
        ...(body.freeOverBdt !== undefined ? { freeOverBdt: body.freeOverBdt ? Number(body.freeOverBdt) : null } : {}),
        ...(body.policyNote !== undefined ? { policyNote: String(body.policyNote).trim() || null } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive ? 1 : 0 } : {})
      },
      include: { courier: true }
    });
    res.json({ zone: mapZoneRow(updated) });
  }));

  app.get('/api/schema-overview', asyncRoute(async (_req, res) => {
    const [
      usersCount,
      sessionsCount,
      otpCount,
      addressesCount,
      categoriesCount,
      productsCount,
      cartsCount,
      cartItemsCount,
      ordersCount,
      orderItemsCount,
      paymentsCount,
      couriersCount,
      zonesCount
    ] = await Promise.all([
      prisma.appUser.count(),
      prisma.userSession.count(),
      prisma.otpVerification.count(),
      prisma.userAddress.count(),
      prisma.productCategory.count(),
      prisma.product.count(),
      prisma.shoppingCart.count(),
      prisma.cartItem.count(),
      prisma.order.count(),
      prisma.orderItem.count(),
      prisma.paymentTransaction.count(),
      prisma.courierService.count(),
      prisma.deliveryZonePolicy.count()
    ]);

    const t = (tableName, rowCount, cols, foreignKeys = []) => ({
      tableName,
      rowCount,
      columns: cols.map((name, idx) => ({ name, pk: idx === 0 })),
      foreignKeys
    });
    const fk = (from, table, to) => ({ from, table, to });

    res.json({
      database: 'PostgreSQL 16 (Prisma ORM)',
      middleware: 'Node.js + Express + Prisma Client',
      tables: [
        t('APP_USERS', usersCount, ['USER_ID', 'FULL_NAME', 'EMAIL', 'PHONE', 'EMAIL_VERIFIED', 'PHONE_VERIFIED', 'COUNTRY_CODE', 'ROLE']),
        t('USER_SESSIONS', sessionsCount, ['SESSION_ID', 'SESSION_TOKEN', 'USER_ID', 'OTP_VERIFIED', 'COUNTRY_CODE', 'LOGIN_AT', 'IS_REVOKED'], [
          fk('USER_ID', 'APP_USERS', 'USER_ID')
        ]),
        t('OTP_VERIFICATIONS', otpCount, ['OTP_ID', 'SESSION_ID', 'USER_ID', 'EMAIL', 'PHONE', 'EMAIL_VERIFIED', 'PHONE_VERIFIED', 'STATUS'], [
          fk('SESSION_ID', 'USER_SESSIONS', 'SESSION_ID'),
          fk('USER_ID', 'APP_USERS', 'USER_ID')
        ]),
        t('USER_ADDRESSES', addressesCount, ['ADDRESS_ID', 'USER_ID', 'DIVISION', 'DISTRICT', 'POSTAL_CODE', 'COUNTRY_CODE'], [
          fk('USER_ID', 'APP_USERS', 'USER_ID')
        ]),
        t('PRODUCT_CATEGORIES', categoriesCount, ['CATEGORY_ID', 'NAME', 'SLUG', 'ORIGIN_REGION']),
        t('PRODUCTS', productsCount, ['PRODUCT_ID', 'CATEGORY_ID', 'SKU', 'NAME', 'PRICE_BDT', 'BD_ONLY_PURCHASE'], [
          fk('CATEGORY_ID', 'PRODUCT_CATEGORIES', 'CATEGORY_ID')
        ]),
        t('SHOPPING_CARTS', cartsCount, ['CART_ID', 'USER_ID', 'SESSION_ID', 'COUNTRY_CODE', 'STATUS'], [
          fk('USER_ID', 'APP_USERS', 'USER_ID'),
          fk('SESSION_ID', 'USER_SESSIONS', 'SESSION_ID')
        ]),
        t('CART_ITEMS', cartItemsCount, ['CART_ITEM_ID', 'CART_ID', 'PRODUCT_ID', 'QUANTITY', 'UNIT_PRICE_BDT'], [
          fk('CART_ID', 'SHOPPING_CARTS', 'CART_ID'),
          fk('PRODUCT_ID', 'PRODUCTS', 'PRODUCT_ID')
        ]),
        t('ORDERS', ordersCount, ['ORDER_ID', 'ORDER_NUMBER', 'USER_ID', 'ADDRESS_ID', 'DELIVERY_COUNTRY_CODE', 'TOTAL_BDT'], [
          fk('USER_ID', 'APP_USERS', 'USER_ID'),
          fk('ADDRESS_ID', 'USER_ADDRESSES', 'ADDRESS_ID')
        ]),
        t('ORDER_ITEMS', orderItemsCount, ['ORDER_ITEM_ID', 'ORDER_ID', 'PRODUCT_ID', 'QUANTITY', 'LINE_TOTAL_BDT'], [
          fk('ORDER_ID', 'ORDERS', 'ORDER_ID'),
          fk('PRODUCT_ID', 'PRODUCTS', 'PRODUCT_ID')
        ]),
        t('PAYMENT_TRANSACTIONS', paymentsCount, ['TRANSACTION_ID', 'ORDER_ID', 'USER_ID', 'PAYMENT_METHOD', 'GATEWAY_REF', 'AMOUNT_BDT'], [
          fk('ORDER_ID', 'ORDERS', 'ORDER_ID'),
          fk('USER_ID', 'APP_USERS', 'USER_ID')
        ]),
        t('COURIER_SERVICES', couriersCount, ['COURIER_ID', 'NAME', 'CODE', 'BASE_CHARGE_BDT', 'SUPPORTS_COD', 'IS_ACTIVE']),
        t('DELIVERY_ZONE_POLICIES', zonesCount, ['ZONE_ID', 'DIVISION', 'DISTRICT', 'POSTAL_CODE', 'COURIER_ID', 'DELIVERY_CHARGE_BDT', 'IS_ACTIVE'], [
          fk('COURIER_ID', 'COURIER_SERVICES', 'COURIER_ID')
        ])
      ]
    });
  }));

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return { app, prisma };
}

if (require.main === module) {
  const { app } = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SHAMMII'S ARCHIVE Prisma API listening on http://0.0.0.0:${PORT}`);
  });
}

module.exports = { createApp };
