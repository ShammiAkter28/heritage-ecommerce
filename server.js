const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');
const { createDatabase, hashPassword, verifyPassword } = require('./db/database');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');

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

const TABLE_NAMES = [
  'APP_USERS',
  'USER_SESSIONS',
  'OTP_VERIFICATIONS',
  'USER_ADDRESSES',
  'PRODUCT_CATEGORIES',
  'PRODUCTS',
  'SHOPPING_CARTS',
  'CART_ITEMS',
  'ORDERS',
  'ORDER_ITEMS',
  'PAYMENT_TRANSACTIONS',
  'COURIER_SERVICES',
  'DELIVERY_ZONE_POLICIES'
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ico': 'image/x-icon'
};

function parseCookies(cookieHeader = '') {
  const result = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) result[key] = val;
  }
  return result;
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Request payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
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
  if (isValidBdPhone(cleaned)) {
    return normalizeBdPhone(cleaned);
  }
  if (countryCode !== 'BD' && /^\+?[1-9]\d{6,14}$/.test(cleaned)) {
    return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  }
  return cleaned;
}

function isValidOtpPhone(phoneRaw, countryCode = 'BD') {
  const cleaned = String(phoneRaw || '').replace(/[\s()-]/g, '');
  if (isValidBdPhone(cleaned)) return true;
  if (countryCode !== 'BD') {
    return /^\+?[1-9]\d{6,14}$/.test(cleaned);
  }
  return false;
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
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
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

function createApp(dbPath) {
  const db = createDatabase(dbPath);

  function createGuestSessionRow(req, res, initialCountryRaw) {
    const newToken = crypto.randomBytes(24).toString('hex');
    const initialCountry = String(initialCountryRaw || 'BD').trim().toUpperCase().slice(0, 2) || 'BD';
    const preset = REGION_PRESETS[initialCountry] || {
      ipRegion: `${initialCountry} International`,
      defaultCurrency: initialCountry === 'BD' ? 'BDT' : 'USD'
    };
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO USER_SESSIONS (
        SESSION_TOKEN, COUNTRY_CODE, VIEW_CURRENCY, IP_REGION, USER_AGENT, LAST_ACTIVE_AT, EXPIRES_AT
      ) VALUES (?, ?, ?, ?, ?, datetime('now'), ?)
    `).run(
      newToken,
      initialCountry,
      preset.defaultCurrency,
      preset.ipRegion,
      String(req.headers['user-agent'] || 'Unknown').slice(0, 255),
      expiresAt
    );
    res.setHeader(
      'Set-Cookie',
      `heritage_sid=${encodeURIComponent(newToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
    return db.prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_TOKEN = ?').get(newToken);
  }

  function attachGuestRecordsToUser(userId, session) {
    db.prepare(`
      UPDATE SHOPPING_CARTS SET USER_ID = ?, UPDATED_AT = datetime('now')
      WHERE SESSION_ID = ? AND STATUS = 'ACTIVE' AND USER_ID IS NULL
    `).run(userId, session.SESSION_ID);

    db.prepare(`
      UPDATE USER_ADDRESSES SET USER_ID = ?
      WHERE SESSION_TOKEN = ? AND USER_ID IS NULL
    `).run(userId, session.SESSION_TOKEN);

    db.prepare(`
      UPDATE ORDERS SET USER_ID = ?
      WHERE SESSION_ID = ? AND USER_ID IS NULL
    `).run(userId, session.SESSION_ID);

    db.prepare(`
      UPDATE PAYMENT_TRANSACTIONS SET USER_ID = ?
      WHERE ORDER_ID IN (SELECT ORDER_ID FROM ORDERS WHERE USER_ID = ?) AND USER_ID IS NULL
    `).run(userId, userId);
  }

  function getOrCreateSession(req, res, urlObj) {
    const cookies = parseCookies(req.headers.cookie);
    const headerToken = req.headers['x-session-token'];
    const token = (typeof headerToken === 'string' && headerToken.trim()) || cookies.heritage_sid || '';
    const requestedCountryHeader = req.headers['x-country-code'];
    const requestedCountryQuery = urlObj.searchParams.get('country');

    let session = token
      ? db.prepare(`
          SELECT * FROM USER_SESSIONS
          WHERE SESSION_TOKEN = ? AND IS_REVOKED = 0 AND EXPIRES_AT > ?
        `).get(token, new Date().toISOString())
      : null;

    if (!session) {
      session = createGuestSessionRow(req, res, requestedCountryHeader || requestedCountryQuery || 'BD');
    } else if (requestedCountryHeader) {
      const overrideCountry = String(requestedCountryHeader).trim().toUpperCase().slice(0, 2);
      if (overrideCountry && overrideCountry !== session.COUNTRY_CODE) {
        const preset = REGION_PRESETS[overrideCountry] || {
          ipRegion: `${overrideCountry} International`,
          defaultCurrency: overrideCountry === 'BD' ? 'BDT' : 'USD'
        };
        db.prepare(`
          UPDATE USER_SESSIONS
          SET COUNTRY_CODE = ?, IP_REGION = ?, LAST_ACTIVE_AT = datetime('now'), UPDATED_AT = datetime('now')
          WHERE SESSION_ID = ?
        `).run(overrideCountry, preset.ipRegion, session.SESSION_ID);
        session = db.prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_ID = ?').get(session.SESSION_ID);
      }
    } else {
      db.prepare(`UPDATE USER_SESSIONS SET LAST_ACTIVE_AT = datetime('now') WHERE SESSION_ID = ?`).run(session.SESSION_ID);
    }

    return session;
  }

  function getActiveCart(session) {
    const cart = session.USER_ID
      ? db.prepare(`
          SELECT * FROM SHOPPING_CARTS
          WHERE STATUS = 'ACTIVE' AND (USER_ID = ? OR SESSION_ID = ?)
          ORDER BY CART_ID DESC LIMIT 1
        `).get(session.USER_ID, session.SESSION_ID)
      : db.prepare(`
          SELECT * FROM SHOPPING_CARTS
          WHERE STATUS = 'ACTIVE' AND SESSION_ID = ?
          ORDER BY CART_ID DESC LIMIT 1
        `).get(session.SESSION_ID);

    if (!cart) {
      return {
        cartId: null,
        items: [],
        itemCount: 0,
        subtotalBdt: 0
      };
    }

    const items = db.prepare(`
      SELECT
        ci.CART_ITEM_ID,
        ci.PRODUCT_ID,
        ci.QUANTITY,
        ci.UNIT_PRICE_BDT,
        p.NAME,
        p.SLUG,
        p.SKU,
        p.IMAGE_URL,
        p.HERITAGE_ORIGIN,
        p.STOCK_QTY,
        p.PRICE_BDT AS CURRENT_PRICE_BDT
      FROM CART_ITEMS ci
      JOIN PRODUCTS p ON p.PRODUCT_ID = ci.PRODUCT_ID
      WHERE ci.CART_ID = ?
      ORDER BY ci.CART_ITEM_ID DESC
    `).all(cart.CART_ID);

    let itemCount = 0;
    let subtotalBdt = 0;
    for (const item of items) {
      itemCount += item.QUANTITY;
      subtotalBdt += item.QUANTITY * item.CURRENT_PRICE_BDT;
    }

    return {
      cartId: cart.CART_ID,
      items,
      itemCount,
      subtotalBdt
    };
  }

  function ensureBdAccess(session, res, extraCountry = 'BD') {
    const effective = String(extraCountry || session.COUNTRY_CODE).trim().toUpperCase();
    if (session.COUNTRY_CODE !== 'BD' || effective !== 'BD') {
      sendJson(res, 403, {
        error:
          'Worldwide visitors can explore the entire heritage showcase, while Add to Cart and Purchasing are exclusively enabled within Bangladesh (BD).',
        code: 'BD_ONLY_RESTRICTION',
        currentCountry: session.COUNTRY_CODE,
        requestedDeliveryCountry: effective,
        allowedCountry: 'BD'
      });
      return false;
    }
    return true;
  }

  function getSessionPayload(session) {
    const user = session.USER_ID
      ? db.prepare(`
          SELECT USER_ID, FULL_NAME, EMAIL, PHONE, EMAIL_VERIFIED, PHONE_VERIFIED, COUNTRY_CODE, ROLE, CREATED_AT
          FROM APP_USERS WHERE USER_ID = ?
        `).get(session.USER_ID)
      : null;

    const cart = getActiveCart(session);
    return {
      sessionToken: session.SESSION_TOKEN,
      countryCode: session.COUNTRY_CODE,
      countryName: (REGION_PRESETS[session.COUNTRY_CODE] && REGION_PRESETS[session.COUNTRY_CODE].name) || session.COUNTRY_CODE,
      viewCurrency: session.VIEW_CURRENCY,
      ipRegion: session.IP_REGION,
      canPurchase: session.COUNTRY_CODE === 'BD',
      otpVerified: Boolean(session.OTP_VERIFIED),
      emailVerified: Boolean(session.EMAIL_VERIFIED || (user && user.EMAIL_VERIFIED)),
      phoneVerified: Boolean(session.PHONE_VERIFIED || (user && user.PHONE_VERIFIED)),
      bdOnlyPolicy: {
        worldwideBrowse: true,
        cartAndPurchaseCountry: 'BD',
        currency: 'BDT'
      },
      user,
      cartSummary: {
        itemCount: cart.itemCount,
        subtotalBdt: cart.subtotalBdt
      }
    };
  }

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const pathname = urlObj.pathname;

      if (pathname.startsWith('/api/')) {
        const session = getOrCreateSession(req, res, urlObj);

        if (req.method === 'GET' && pathname === '/api/health') {
          return sendJson(res, 200, { ok: true, policy: 'WORLDWIDE_BROWSE_BD_ONLY_PURCHASE' });
        }

        if (req.method === 'GET' && pathname === '/api/session') {
          return sendJson(res, 200, getSessionPayload(session));
        }

        if (req.method === 'POST' && pathname === '/api/session/region') {
          const body = await readJsonBody(req);
          const nextCountry = String(body.countryCode || 'BD').trim().toUpperCase().slice(0, 2);
          if (!nextCountry) {
            return sendJson(res, 400, { error: 'countryCode is required' });
          }
          const preset = REGION_PRESETS[nextCountry] || {
            name: nextCountry,
            ipRegion: `${nextCountry} International`,
            defaultCurrency: nextCountry === 'BD' ? 'BDT' : 'USD'
          };
          const nextCurrency = String(body.viewCurrency || preset.defaultCurrency).toUpperCase();
          db.prepare(`
            UPDATE USER_SESSIONS
            SET COUNTRY_CODE = ?, VIEW_CURRENCY = ?, IP_REGION = ?, UPDATED_AT = datetime('now')
            WHERE SESSION_ID = ?
          `).run(nextCountry, nextCurrency, preset.ipRegion, session.SESSION_ID);
          const updated = db.prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_ID = ?').get(session.SESSION_ID);
          return sendJson(res, 200, getSessionPayload(updated));
        }

        if (req.method === 'POST' && pathname === '/api/auth/otp/request') {
          const body = await readJsonBody(req);
          const email = String(body.email || '').trim().toLowerCase();
          const requestedCountry = String(body.countryCode || session.COUNTRY_CODE || 'BD')
            .trim()
            .toUpperCase()
            .slice(0, 2);
          const rawPhone = String(body.phone || '').trim();
          const phone = normalizeAnyPhone(rawPhone, requestedCountry);
          const existingUser = isValidEmail(email)
            ? db.prepare('SELECT * FROM APP_USERS WHERE EMAIL = ?').get(email)
            : null;
          const fullName = String(body.fullName || (existingUser && existingUser.FULL_NAME) || '').trim();

          if (!isValidEmail(email)) {
            return sendJson(res, 400, { error: 'Please enter a valid email address.' });
          }
          if (!isValidOtpPhone(rawPhone, requestedCountry)) {
            return sendJson(res, 400, {
              error:
                requestedCountry === 'BD'
                  ? 'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).'
                  : 'Please enter a valid phone number (e.g. 017XXXXXXXX or +14155550199).'
            });
          }
          if (!fullName || fullName.length < 2) {
            return sendJson(res, 400, { error: 'Please enter your full name (min 2 characters).' });
          }

          if (requestedCountry && requestedCountry !== session.COUNTRY_CODE) {
            const preset = REGION_PRESETS[requestedCountry] || {
              ipRegion: `${requestedCountry} International`,
              defaultCurrency: requestedCountry === 'BD' ? 'BDT' : 'USD'
            };
            db.prepare(`
              UPDATE USER_SESSIONS
              SET COUNTRY_CODE = ?, VIEW_CURRENCY = ?, IP_REGION = ?, UPDATED_AT = datetime('now')
              WHERE SESSION_ID = ?
            `).run(requestedCountry, preset.defaultCurrency, preset.ipRegion, session.SESSION_ID);
          }

          db.prepare(`
            UPDATE OTP_VERIFICATIONS
            SET STATUS = 'SUPERSEDED'
            WHERE SESSION_ID = ? AND STATUS = 'PENDING'
          `).run(session.SESSION_ID);

          const emailOtp = generateSixDigitOtp();
          const phoneOtp = generateSixDigitOtp();
          const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

          const inserted = db.prepare(`
            INSERT INTO OTP_VERIFICATIONS (
              SESSION_ID, USER_ID, FULL_NAME, EMAIL, PHONE,
              EMAIL_OTP_HASH, PHONE_OTP_HASH, EMAIL_VERIFIED, PHONE_VERIFIED,
              ATTEMPTS, MAX_ATTEMPTS, STATUS, EXPIRES_AT
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 5, 'PENDING', ?)
          `).run(
            session.SESSION_ID,
            existingUser ? existingUser.USER_ID : null,
            fullName,
            email,
            phone,
            hashOtp(emailOtp),
            hashOtp(phoneOtp),
            expiresAt
          );

          if (process.env.NODE_ENV !== 'test') {
            console.log(`[OTP DISPATCH] Email -> ${email}: ${emailOtp} | Phone -> ${phone}: ${phoneOtp}`);
          }

          const exposePreview = process.env.NODE_ENV !== 'production';
          return sendJson(res, 200, {
            challengeId: Number(inserted.lastInsertRowid),
            email,
            phone,
            maskedEmail: maskEmail(email),
            maskedPhone: maskPhone(phone),
            expiresInSeconds: 600,
            channelStatus: { emailVerified: false, phoneVerified: false },
            ...(exposePreview ? { devOtpPreview: { emailOtp, phoneOtp } } : {}),
            message: '6-digit verification OTPs sent to your email and phone number.'
          });
        }

        if (req.method === 'POST' && pathname === '/api/auth/otp/verify') {
          const body = await readJsonBody(req);
          const challengeId = Number(body.challengeId);
          const emailOtpInput = String(body.emailOtp || '').trim();
          const phoneOtpInput = String(body.phoneOtp || '').trim();

          if (!challengeId) {
            return sendJson(res, 400, { error: 'OTP challengeId is required.' });
          }
          if (!emailOtpInput && !phoneOtpInput) {
            return sendJson(res, 400, { error: 'Please enter the Email OTP and Phone OTP.' });
          }

          const challenge = db.prepare(`
            SELECT * FROM OTP_VERIFICATIONS
            WHERE OTP_ID = ? AND SESSION_ID = ?
          `).get(challengeId, session.SESSION_ID);

          if (!challenge || challenge.STATUS !== 'PENDING') {
            return sendJson(res, 400, { error: 'OTP challenge is no longer active. Please request a new OTP.' });
          }
          if (new Date(challenge.EXPIRES_AT).getTime() <= Date.now()) {
            db.prepare(`UPDATE OTP_VERIFICATIONS SET STATUS = 'EXPIRED' WHERE OTP_ID = ?`).run(challenge.OTP_ID);
            return sendJson(res, 400, { error: 'OTP has expired. Please request a new OTP.' });
          }
          if (challenge.ATTEMPTS >= challenge.MAX_ATTEMPTS) {
            db.prepare(`UPDATE OTP_VERIFICATIONS SET STATUS = 'EXPIRED' WHERE OTP_ID = ?`).run(challenge.OTP_ID);
            return sendJson(res, 429, { error: 'Too many failed OTP attempts. Please request a new OTP.' });
          }

          let nextEmailVerified = Boolean(challenge.EMAIL_VERIFIED);
          let nextPhoneVerified = Boolean(challenge.PHONE_VERIFIED);
          const errors = [];

          if (!nextEmailVerified) {
            if (!emailOtpInput) {
              errors.push('Email OTP is required');
            } else if (hashOtp(emailOtpInput) === challenge.EMAIL_OTP_HASH) {
              nextEmailVerified = true;
            } else {
              errors.push('Invalid Email OTP');
            }
          }

          if (!nextPhoneVerified) {
            if (!phoneOtpInput) {
              errors.push('Phone OTP is required');
            } else if (hashOtp(phoneOtpInput) === challenge.PHONE_OTP_HASH) {
              nextPhoneVerified = true;
            } else {
              errors.push('Invalid Phone OTP');
            }
          }

          if (errors.length > 0) {
            const nextAttempts = challenge.ATTEMPTS + 1;
            const nextStatus = nextAttempts >= challenge.MAX_ATTEMPTS ? 'EXPIRED' : 'PENDING';
            db.prepare(`
              UPDATE OTP_VERIFICATIONS
              SET EMAIL_VERIFIED = ?, PHONE_VERIFIED = ?, ATTEMPTS = ?, STATUS = ?
              WHERE OTP_ID = ?
            `).run(nextEmailVerified ? 1 : 0, nextPhoneVerified ? 1 : 0, nextAttempts, nextStatus, challenge.OTP_ID);

            return sendJson(res, 400, {
              error: `${errors.join(' & ')}.`,
              channelStatus: { emailVerified: nextEmailVerified, phoneVerified: nextPhoneVerified },
              attemptsRemaining: Math.max(0, challenge.MAX_ATTEMPTS - nextAttempts)
            });
          }

          if (!nextEmailVerified || !nextPhoneVerified) {
            db.prepare(`
              UPDATE OTP_VERIFICATIONS
              SET EMAIL_VERIFIED = ?, PHONE_VERIFIED = ?
              WHERE OTP_ID = ?
            `).run(nextEmailVerified ? 1 : 0, nextPhoneVerified ? 1 : 0, challenge.OTP_ID);

            return sendJson(res, 200, {
              verificationComplete: false,
              channelStatus: { emailVerified: nextEmailVerified, phoneVerified: nextPhoneVerified },
              message: 'Partial verification saved. Please verify both Email and Phone OTPs.'
            });
          }

          let user = db.prepare('SELECT * FROM APP_USERS WHERE EMAIL = ?').get(challenge.EMAIL);
          if (!user) {
            const randomSecret = crypto.randomBytes(24).toString('hex');
            const created = db.prepare(`
              INSERT INTO APP_USERS (
                FULL_NAME, EMAIL, PHONE, EMAIL_VERIFIED, PHONE_VERIFIED,
                EMAIL_VERIFIED_AT, PHONE_VERIFIED_AT, PASSWORD_HASH, COUNTRY_CODE, ROLE
              ) VALUES (?, ?, ?, 1, 1, datetime('now'), datetime('now'), ?, ?, 'CUSTOMER')
            `).run(
              challenge.FULL_NAME,
              challenge.EMAIL,
              challenge.PHONE,
              hashPassword(randomSecret),
              session.COUNTRY_CODE || 'BD'
            );
            user = db.prepare('SELECT * FROM APP_USERS WHERE USER_ID = ?').get(created.lastInsertRowid);
          } else {
            db.prepare(`
              UPDATE APP_USERS
              SET FULL_NAME = COALESCE(NULLIF(?, ''), FULL_NAME),
                  PHONE = ?,
                  EMAIL_VERIFIED = 1,
                  PHONE_VERIFIED = 1,
                  EMAIL_VERIFIED_AT = COALESCE(EMAIL_VERIFIED_AT, datetime('now')),
                  PHONE_VERIFIED_AT = datetime('now'),
                  UPDATED_AT = datetime('now')
              WHERE USER_ID = ?
            `).run(challenge.FULL_NAME, challenge.PHONE, user.USER_ID);
            user = db.prepare('SELECT * FROM APP_USERS WHERE USER_ID = ?').get(user.USER_ID);
          }

          db.prepare(`
            UPDATE OTP_VERIFICATIONS
            SET USER_ID = ?, EMAIL_VERIFIED = 1, PHONE_VERIFIED = 1, STATUS = 'VERIFIED', VERIFIED_AT = datetime('now')
            WHERE OTP_ID = ?
          `).run(user.USER_ID, challenge.OTP_ID);

          db.prepare(`
            UPDATE USER_SESSIONS
            SET USER_ID = ?,
                OTP_VERIFIED = 1,
                EMAIL_VERIFIED = 1,
                PHONE_VERIFIED = 1,
                OTP_VERIFIED_AT = datetime('now'),
                LOGIN_AT = datetime('now'),
                LAST_ACTIVE_AT = datetime('now'),
                UPDATED_AT = datetime('now')
            WHERE SESSION_ID = ?
          `).run(user.USER_ID, session.SESSION_ID);

          attachGuestRecordsToUser(user.USER_ID, session);
          const updated = db.prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_ID = ?').get(session.SESSION_ID);
          return sendJson(res, 200, {
            verificationComplete: true,
            channelStatus: { emailVerified: true, phoneVerified: true },
            ...getSessionPayload(updated)
          });
        }

        if (req.method === 'POST' && pathname === '/api/auth/register') {
          const body = await readJsonBody(req);
          const fullName = String(body.fullName || '').trim();
          const email = String(body.email || '').trim().toLowerCase();
          const phone = normalizeBdPhone(body.phone || '');
          const password = String(body.password || '');

          if (!fullName || !email || password.length < 6) {
            return sendJson(res, 400, { error: 'Full name, valid email, and password (min 6 chars) are required.' });
          }
          if (phone && !isValidBdPhone(phone)) {
            return sendJson(res, 400, { error: 'Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).' });
          }
          const existing = db.prepare('SELECT USER_ID FROM APP_USERS WHERE EMAIL = ?').get(email);
          if (existing) {
            return sendJson(res, 409, { error: 'An account with this email already exists.' });
          }

          const inserted = db.prepare(`
            INSERT INTO APP_USERS (FULL_NAME, EMAIL, PHONE, PASSWORD_HASH, COUNTRY_CODE, ROLE)
            VALUES (?, ?, ?, ?, 'BD', 'CUSTOMER')
          `).run(fullName, email, phone || null, hashPassword(password));

          db.prepare(`
            UPDATE USER_SESSIONS
            SET USER_ID = ?, LOGIN_AT = datetime('now'), LAST_ACTIVE_AT = datetime('now'), UPDATED_AT = datetime('now')
            WHERE SESSION_ID = ?
          `).run(inserted.lastInsertRowid, session.SESSION_ID);

          attachGuestRecordsToUser(inserted.lastInsertRowid, session);

          const updated = db.prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_ID = ?').get(session.SESSION_ID);
          return sendJson(res, 201, getSessionPayload(updated));
        }

        if (req.method === 'POST' && pathname === '/api/auth/login') {
          const body = await readJsonBody(req);
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');

          const user = db.prepare('SELECT * FROM APP_USERS WHERE EMAIL = ? AND IS_ACTIVE = 1').get(email);
          if (!user || !verifyPassword(password, user.PASSWORD_HASH)) {
            return sendJson(res, 401, { error: 'Invalid email or password.' });
          }

          db.prepare(`
            UPDATE USER_SESSIONS
            SET USER_ID = ?, LOGIN_AT = datetime('now'), LAST_ACTIVE_AT = datetime('now'), UPDATED_AT = datetime('now')
            WHERE SESSION_ID = ?
          `).run(user.USER_ID, session.SESSION_ID);

          attachGuestRecordsToUser(user.USER_ID, session);

          const updated = db.prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_ID = ?').get(session.SESSION_ID);
          return sendJson(res, 200, getSessionPayload(updated));
        }

        if (req.method === 'POST' && pathname === '/api/auth/logout') {
          db.prepare(`
            UPDATE USER_SESSIONS
            SET IS_REVOKED = 1, UPDATED_AT = datetime('now')
            WHERE SESSION_ID = ?
          `).run(session.SESSION_ID);
          const freshSession = createGuestSessionRow(req, res, session.COUNTRY_CODE);
          return sendJson(res, 200, getSessionPayload(freshSession));
        }

        if (req.method === 'GET' && pathname === '/api/categories') {
          const categories = db.prepare(`
            SELECT
              c.*,
              (SELECT COUNT(*) FROM PRODUCTS p WHERE p.CATEGORY_ID = c.CATEGORY_ID AND p.IS_ACTIVE = 1) AS PRODUCT_COUNT
            FROM PRODUCT_CATEGORIES c
            WHERE c.IS_ACTIVE = 1
            ORDER BY c.DISPLAY_ORDER ASC, c.CATEGORY_ID ASC
          `).all();
          return sendJson(res, 200, { categories });
        }

        if (req.method === 'GET' && pathname === '/api/products') {
          const categorySlug = urlObj.searchParams.get('category');
          const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
          const featured = urlObj.searchParams.get('featured');

          let sql = `
            SELECT
              p.*,
              c.NAME AS CATEGORY_NAME,
              c.SLUG AS CATEGORY_SLUG,
              c.ORIGIN_REGION AS CATEGORY_REGION
            FROM PRODUCTS p
            JOIN PRODUCT_CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
            WHERE p.IS_ACTIVE = 1
          `;
          const params = [];
          if (categorySlug && categorySlug !== 'all') {
            sql += ' AND c.SLUG = ?';
            params.push(categorySlug);
          }
          if (featured === '1') {
            sql += ' AND p.IS_FEATURED = 1';
          }
          if (q) {
            sql += ` AND (
              LOWER(p.NAME) LIKE ? OR
              LOWER(p.ARTISAN_NAME) LIKE ? OR
              LOWER(p.HERITAGE_ORIGIN) LIKE ? OR
              LOWER(p.STORY) LIKE ? OR
              LOWER(c.NAME) LIKE ?
            )`;
            const like = `%${q}%`;
            params.push(like, like, like, like, like);
          }
          sql += ' ORDER BY p.IS_FEATURED DESC, p.PRODUCT_ID ASC';

          const products = db.prepare(sql).all(...params);
          return sendJson(res, 200, { products });
        }

        if (req.method === 'GET' && pathname.startsWith('/api/products/')) {
          const slug = decodeURIComponent(pathname.slice('/api/products/'.length));
          const product = db.prepare(`
            SELECT
              p.*,
              c.NAME AS CATEGORY_NAME,
              c.SLUG AS CATEGORY_SLUG,
              c.ORIGIN_REGION AS CATEGORY_REGION
            FROM PRODUCTS p
            JOIN PRODUCT_CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
            WHERE p.SLUG = ? AND p.IS_ACTIVE = 1
          `).get(slug);
          if (!product) {
            return sendJson(res, 404, { error: 'Heritage piece not found.' });
          }
          return sendJson(res, 200, { product });
        }

        if (req.method === 'GET' && pathname === '/api/cart') {
          const cart = getActiveCart(session);
          return sendJson(res, 200, {
            ...cart,
            canPurchase: session.COUNTRY_CODE === 'BD',
            countryCode: session.COUNTRY_CODE,
            shippingEstimateInsideDhaka: calculateShippingBdt(cart.subtotalBdt, 'Dhaka'),
            shippingEstimateOutsideDhaka: calculateShippingBdt(cart.subtotalBdt, 'Chattogram')
          });
        }

        if (req.method === 'POST' && pathname === '/api/cart/items') {
          const body = await readJsonBody(req);
          if (!ensureBdAccess(session, res, body.countryCode || 'BD')) return;

          const productId = Number(body.productId);
          const quantity = Math.max(1, Math.min(20, Number(body.quantity || 1)));
          const product = db.prepare('SELECT * FROM PRODUCTS WHERE PRODUCT_ID = ? AND IS_ACTIVE = 1').get(productId);
          if (!product) {
            return sendJson(res, 404, { error: 'Product not found.' });
          }
          if (product.STOCK_QTY < 1) {
            return sendJson(res, 409, { error: 'This heritage piece is currently sold out.' });
          }

          let cart = session.USER_ID
            ? db.prepare(`
                SELECT * FROM SHOPPING_CARTS
                WHERE STATUS = 'ACTIVE' AND (USER_ID = ? OR SESSION_ID = ?)
                ORDER BY CART_ID DESC LIMIT 1
              `).get(session.USER_ID, session.SESSION_ID)
            : db.prepare(`
                SELECT * FROM SHOPPING_CARTS
                WHERE STATUS = 'ACTIVE' AND SESSION_ID = ?
                ORDER BY CART_ID DESC LIMIT 1
              `).get(session.SESSION_ID);

          if (!cart) {
            const created = db.prepare(`
              INSERT INTO SHOPPING_CARTS (USER_ID, SESSION_ID, COUNTRY_CODE, STATUS)
              VALUES (?, ?, 'BD', 'ACTIVE')
            `).run(session.USER_ID || null, session.SESSION_ID);
            cart = db.prepare('SELECT * FROM SHOPPING_CARTS WHERE CART_ID = ?').get(created.lastInsertRowid);
          }

          const existingItem = db.prepare(`
            SELECT * FROM CART_ITEMS WHERE CART_ID = ? AND PRODUCT_ID = ?
          `).get(cart.CART_ID, product.PRODUCT_ID);

          const nextQty = (existingItem ? existingItem.QUANTITY : 0) + quantity;
          if (nextQty > product.STOCK_QTY) {
            return sendJson(res, 409, {
              error: `Only ${product.STOCK_QTY} authentic piece(s) remaining in our Dhaka atelier.`
            });
          }

          if (existingItem) {
            db.prepare(`
              UPDATE CART_ITEMS SET QUANTITY = ?, UNIT_PRICE_BDT = ? WHERE CART_ITEM_ID = ?
            `).run(nextQty, product.PRICE_BDT, existingItem.CART_ITEM_ID);
          } else {
            db.prepare(`
              INSERT INTO CART_ITEMS (CART_ID, PRODUCT_ID, QUANTITY, UNIT_PRICE_BDT)
              VALUES (?, ?, ?, ?)
            `).run(cart.CART_ID, product.PRODUCT_ID, quantity, product.PRICE_BDT);
          }

          db.prepare("UPDATE SHOPPING_CARTS SET UPDATED_AT = datetime('now') WHERE CART_ID = ?").run(cart.CART_ID);
          return sendJson(res, 200, {
            message: `${product.NAME} added to your Bangladesh cart.`,
            cart: getActiveCart(session)
          });
        }

        if (req.method === 'PATCH' && pathname.startsWith('/api/cart/items/')) {
          if (!ensureBdAccess(session, res)) return;
          const itemId = Number(pathname.slice('/api/cart/items/'.length));
          const body = await readJsonBody(req);
          const quantity = Number(body.quantity);

          const activeCart = getActiveCart(session);
          const item = activeCart.items.find((i) => i.CART_ITEM_ID === itemId);
          if (!item) {
            return sendJson(res, 404, { error: 'Cart item not found.' });
          }

          if (quantity <= 0) {
            db.prepare('DELETE FROM CART_ITEMS WHERE CART_ITEM_ID = ?').run(itemId);
          } else {
            if (quantity > item.STOCK_QTY) {
              return sendJson(res, 409, { error: `Only ${item.STOCK_QTY} unit(s) available.` });
            }
            db.prepare('UPDATE CART_ITEMS SET QUANTITY = ? WHERE CART_ITEM_ID = ?').run(quantity, itemId);
          }
          return sendJson(res, 200, { cart: getActiveCart(session) });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/cart/items/')) {
          if (!ensureBdAccess(session, res)) return;
          const itemId = Number(pathname.slice('/api/cart/items/'.length));
          const activeCart = getActiveCart(session);
          const item = activeCart.items.find((i) => i.CART_ITEM_ID === itemId);
          if (!item) {
            return sendJson(res, 404, { error: 'Cart item not found.' });
          }
          db.prepare('DELETE FROM CART_ITEMS WHERE CART_ITEM_ID = ?').run(itemId);
          return sendJson(res, 200, { cart: getActiveCart(session) });
        }

        if (req.method === 'GET' && pathname === '/api/addresses') {
          const addresses = session.USER_ID
            ? db.prepare(`
                SELECT * FROM USER_ADDRESSES
                WHERE USER_ID = ? OR SESSION_TOKEN = ?
                ORDER BY IS_DEFAULT DESC, ADDRESS_ID DESC
              `).all(session.USER_ID, session.SESSION_TOKEN)
            : db.prepare(`
                SELECT * FROM USER_ADDRESSES
                WHERE SESSION_TOKEN = ?
                ORDER BY IS_DEFAULT DESC, ADDRESS_ID DESC
              `).all(session.SESSION_TOKEN);
          return sendJson(res, 200, { addresses });
        }

        if (req.method === 'POST' && pathname === '/api/addresses') {
          const body = await readJsonBody(req);
          const countryCode = String(body.countryCode || 'BD').trim().toUpperCase();
          if (!ensureBdAccess(session, res, countryCode)) return;

          const recipientName = String(body.recipientName || '').trim();
          const phone = normalizeBdPhone(body.phone);
          const division = String(body.division || '').trim();
          const district = String(body.district || '').trim();
          const postalCode = String(body.postalCode || '').trim();
          const streetAddress = String(body.streetAddress || '').trim();

          if (!recipientName || !district || !streetAddress) {
            return sendJson(res, 400, { error: 'Recipient name, district, and street address are required.' });
          }
          if (!BD_DIVISIONS.has(division)) {
            return sendJson(res, 400, { error: 'Please select a valid Bangladesh division.' });
          }
          if (!isValidBdPhone(phone)) {
            return sendJson(res, 400, { error: 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).' });
          }
          if (!/^\d{4}$/.test(postalCode)) {
            return sendJson(res, 400, { error: 'Bangladesh postal codes must be 4 digits (e.g. 1212).' });
          }

          const inserted = db.prepare(`
            INSERT INTO USER_ADDRESSES (
              USER_ID, SESSION_TOKEN, RECIPIENT_NAME, PHONE, DIVISION, DISTRICT, POSTAL_CODE, STREET_ADDRESS, COUNTRY_CODE, IS_DEFAULT
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'BD', 1)
          `).run(
            session.USER_ID || null,
            session.SESSION_TOKEN,
            recipientName,
            phone,
            division,
            district,
            postalCode,
            streetAddress
          );
          const address = db.prepare('SELECT * FROM USER_ADDRESSES WHERE ADDRESS_ID = ?').get(inserted.lastInsertRowid);
          return sendJson(res, 201, { address });
        }

        if (req.method === 'POST' && pathname === '/api/checkout') {
          const body = await readJsonBody(req);
          const deliveryCountry = String(body.deliveryCountryCode || 'BD').trim().toUpperCase();
          if (!ensureBdAccess(session, res, deliveryCountry)) return;

          const cart = getActiveCart(session);
          if (!cart.cartId || cart.items.length === 0) {
            return sendJson(res, 400, { error: 'Your Bangladesh shopping cart is empty.' });
          }

          const paymentMethod = String(body.paymentMethod || '').trim().toUpperCase();
          const providerMeta = PAYMENT_PROVIDERS[paymentMethod];
          if (!providerMeta) {
            return sendJson(res, 400, {
              error: 'Select a supported Bangladesh payment method (bKash, Nagad, Rocket, BD Card, or COD).'
            });
          }

          const payerPhone = body.payerPhone ? normalizeBdPhone(body.payerPhone) : null;
          if (['BKASH', 'NAGAD', 'ROCKET'].includes(paymentMethod) && !isValidBdPhone(payerPhone)) {
            return sendJson(res, 400, {
              error: `Enter a valid Bangladesh wallet number for ${paymentMethod}.`
            });
          }

          let addressRecord = null;
          if (body.addressId) {
            addressRecord = db.prepare('SELECT * FROM USER_ADDRESSES WHERE ADDRESS_ID = ?').get(Number(body.addressId));
            if (!addressRecord || addressRecord.COUNTRY_CODE !== 'BD') {
              return sendJson(res, 400, { error: 'Selected Bangladesh delivery address not found.' });
            }
          } else {
            const addr = body.address || {};
            const addrCountry = String(addr.countryCode || deliveryCountry || 'BD').trim().toUpperCase();
            if (addrCountry !== 'BD') {
              return sendJson(res, 403, {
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
              return sendJson(res, 400, { error: 'Complete recipient name, district, and street address.' });
            }
            if (!BD_DIVISIONS.has(division)) {
              return sendJson(res, 400, { error: 'Select one of the 8 Bangladesh divisions.' });
            }
            if (!isValidBdPhone(phone)) {
              return sendJson(res, 400, { error: 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).' });
            }
            if (!/^\d{4}$/.test(postalCode)) {
              return sendJson(res, 400, { error: 'Enter a 4-digit Bangladesh postal code.' });
            }

            const addrInsert = db.prepare(`
              INSERT INTO USER_ADDRESSES (
                USER_ID, SESSION_TOKEN, RECIPIENT_NAME, PHONE, DIVISION, DISTRICT, POSTAL_CODE, STREET_ADDRESS, COUNTRY_CODE, IS_DEFAULT
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'BD', 1)
            `).run(
              session.USER_ID || null,
              session.SESSION_TOKEN,
              recipientName,
              phone,
              division,
              district,
              postalCode,
              streetAddress
            );
            addressRecord = db.prepare('SELECT * FROM USER_ADDRESSES WHERE ADDRESS_ID = ?').get(addrInsert.lastInsertRowid);
          }

          const zonePolicy = db.prepare(`
            SELECT z.*, cs.NAME AS COURIER_NAME, cs.IS_ACTIVE AS COURIER_ACTIVE
            FROM DELIVERY_ZONE_POLICIES z
            LEFT JOIN COURIER_SERVICES cs ON cs.COURIER_ID = z.COURIER_ID
            WHERE LOWER(z.DIVISION) = LOWER(?) AND LOWER(z.DISTRICT) = LOWER(?)
          `).get(addressRecord.DIVISION, addressRecord.DISTRICT);

          if (zonePolicy && !zonePolicy.IS_ACTIVE) {
            return sendJson(res, 400, {
              error: `Delivery to ${addressRecord.DISTRICT}, ${addressRecord.DIVISION} is currently inactive by admin delivery policy.`
            });
          }

          const subtotalBdt = cart.subtotalBdt;
          const shippingFeeBdt = zonePolicy
            ? (zonePolicy.FREE_OVER_BDT && subtotalBdt >= zonePolicy.FREE_OVER_BDT ? 0 : Number(zonePolicy.DELIVERY_CHARGE_BDT || 0))
            : calculateShippingBdt(subtotalBdt, addressRecord.DIVISION);
          const totalBdt = subtotalBdt + shippingFeeBdt;
          const orderNumber = `HRT-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
          const gatewayRef = `${providerMeta.prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

          try {
            db.exec('BEGIN');

            for (const item of cart.items) {
              const stockRes = db.prepare(`
                UPDATE PRODUCTS
                SET STOCK_QTY = STOCK_QTY - ?
                WHERE PRODUCT_ID = ? AND STOCK_QTY >= ?
              `).run(item.QUANTITY, item.PRODUCT_ID, item.QUANTITY);
              if (stockRes.changes === 0) {
                throw new Error(`Insufficient stock for ${item.NAME}`);
              }
            }

            const orderRes = db.prepare(`
              INSERT INTO ORDERS (
                ORDER_NUMBER, USER_ID, SESSION_ID, ADDRESS_ID, SHIPPING_SNAPSHOT_JSON,
                DELIVERY_COUNTRY_CODE, SUBTOTAL_BDT, SHIPPING_FEE_BDT, TOTAL_BDT, CURRENCY,
                ORDER_STATUS, NOTES
              ) VALUES (?, ?, ?, ?, ?, 'BD', ?, ?, ?, 'BDT', 'CONFIRMED', ?)
            `).run(
              orderNumber,
              session.USER_ID || null,
              session.SESSION_ID,
              addressRecord.ADDRESS_ID,
              JSON.stringify(addressRecord),
              subtotalBdt,
              shippingFeeBdt,
              totalBdt,
              String(body.notes || '').slice(0, 400) || null
            );

            const orderId = orderRes.lastInsertRowid;
            const insertOrderItem = db.prepare(`
              INSERT INTO ORDER_ITEMS (
                ORDER_ID, PRODUCT_ID, PRODUCT_NAME, SKU, QUANTITY, UNIT_PRICE_BDT, LINE_TOTAL_BDT
              ) VALUES (?, ?, ?, ?, ?, ?, ?)
            `);

            for (const item of cart.items) {
              insertOrderItem.run(
                orderId,
                item.PRODUCT_ID,
                item.NAME,
                item.SKU,
                item.QUANTITY,
                item.CURRENT_PRICE_BDT,
                item.QUANTITY * item.CURRENT_PRICE_BDT
              );
            }

            db.prepare(`
              INSERT INTO PAYMENT_TRANSACTIONS (
                ORDER_ID, USER_ID, PAYMENT_METHOD, GATEWAY_PROVIDER, GATEWAY_REF,
                AMOUNT_BDT, CURRENCY, PAYMENT_STATUS, PAYER_PHONE, PAID_AT
              ) VALUES (?, ?, ?, ?, ?, ?, 'BDT', ?, ?, ?)
            `).run(
              orderId,
              session.USER_ID || null,
              paymentMethod,
              providerMeta.provider,
              gatewayRef,
              totalBdt,
              providerMeta.status,
              payerPhone || addressRecord.PHONE,
              providerMeta.status === 'PAID' ? new Date().toISOString() : null
            );

            db.prepare(`
              UPDATE SHOPPING_CARTS SET STATUS = 'CONVERTED', UPDATED_AT = datetime('now')
              WHERE CART_ID = ?
            `).run(cart.cartId);

            db.exec('COMMIT');

            const order = db.prepare('SELECT * FROM ORDERS WHERE ORDER_ID = ?').get(orderId);
            const items = db.prepare('SELECT * FROM ORDER_ITEMS WHERE ORDER_ID = ?').all(orderId);
            const transaction = db.prepare('SELECT * FROM PAYMENT_TRANSACTIONS WHERE ORDER_ID = ?').get(orderId);

            return sendJson(res, 201, {
              message: 'Order confirmed for Bangladesh delivery.',
              order,
              items,
              transaction
            });
          } catch (err) {
            db.exec('ROLLBACK');
            return sendJson(res, 409, { error: err.message || 'Checkout could not be completed.' });
          }
        }

        if (req.method === 'GET' && pathname === '/api/orders') {
          const orders = session.USER_ID
            ? db.prepare(`
                SELECT o.*, pt.PAYMENT_METHOD, pt.GATEWAY_PROVIDER, pt.GATEWAY_REF, pt.PAYMENT_STATUS
                FROM ORDERS o
                LEFT JOIN PAYMENT_TRANSACTIONS pt ON pt.ORDER_ID = o.ORDER_ID
                WHERE o.USER_ID = ? OR o.SESSION_ID = ?
                ORDER BY o.ORDER_ID DESC
              `).all(session.USER_ID, session.SESSION_ID)
            : db.prepare(`
                SELECT o.*, pt.PAYMENT_METHOD, pt.GATEWAY_PROVIDER, pt.GATEWAY_REF, pt.PAYMENT_STATUS
                FROM ORDERS o
                LEFT JOIN PAYMENT_TRANSACTIONS pt ON pt.ORDER_ID = o.ORDER_ID
                WHERE o.SESSION_ID = ?
                ORDER BY o.ORDER_ID DESC
              `).all(session.SESSION_ID);

          const getItems = db.prepare('SELECT * FROM ORDER_ITEMS WHERE ORDER_ID = ?');
          const hydrated = orders.map((o) => ({
            ...o,
            shippingAddress: JSON.parse(o.SHIPPING_SNAPSHOT_JSON),
            items: getItems.all(o.ORDER_ID)
          }));

          return sendJson(res, 200, { orders: hydrated });
        }

        if (req.method === 'GET' && pathname === '/api/delivery-zones') {
          const zones = db.prepare(`
            SELECT z.*, cs.NAME AS COURIER_NAME, cs.CODE AS COURIER_CODE, cs.IS_ACTIVE AS COURIER_ACTIVE
            FROM DELIVERY_ZONE_POLICIES z
            LEFT JOIN COURIER_SERVICES cs ON cs.COURIER_ID = z.COURIER_ID
            ORDER BY z.DIVISION ASC, z.DISTRICT ASC
          `).all();
          const couriers = db.prepare(`
            SELECT * FROM COURIER_SERVICES WHERE IS_ACTIVE = 1 ORDER BY BASE_CHARGE_BDT ASC, NAME ASC
          `).all();
          return sendJson(res, 200, { zones, couriers });
        }

        if (req.method === 'GET' && pathname === '/api/admin/products') {
          const products = db.prepare(`
            SELECT p.*, c.NAME AS CATEGORY_NAME, c.SLUG AS CATEGORY_SLUG
            FROM PRODUCTS p
            JOIN PRODUCT_CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
            ORDER BY p.PRODUCT_ID DESC
          `).all();
          return sendJson(res, 200, { products });
        }

        if (req.method === 'POST' && pathname === '/api/admin/products') {
          const body = await readJsonBody(req);
          const categoryId = Number(body.categoryId);
          const name = String(body.name || '').trim();
          const priceBdt = Number(body.priceBdt);
          const compareAtBdt = body.compareAtBdt ? Number(body.compareAtBdt) : null;
          const stockQty = Math.max(0, Number(body.stockQty ?? 10));
          const artisanName = String(body.artisanName || 'Shammii Heritage Guild').trim();
          const heritageOrigin = String(body.heritageOrigin || 'Dhaka, Bangladesh').trim();
          const craftEra = String(body.craftEra || 'Curated Archive').trim();
          const material = String(body.material || 'Natural authentic craft / agro grade').trim();
          const dimensions = String(body.dimensions || 'Standard unit').trim();
          const story = String(body.story || `${name} curated for SHAMMII'S ARCHIVE.`).trim();
          const imageUrl = String(body.imageUrl || '/images/jamdani-saree.jpg').trim();
          const isActive = body.isActive === undefined ? 1 : body.isActive ? 1 : 0;

          if (!categoryId || !name || !Number.isFinite(priceBdt) || priceBdt < 0) {
            return sendJson(res, 400, { error: 'Category, product name, and valid price (BDT) are required.' });
          }

          const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product';
          const uniqueSuffix = crypto.randomInt(100, 999);
          const slug = String(body.slug || `${baseSlug}-${uniqueSuffix}`).trim();
          const sku = String(body.sku || `HRT-ADM-${crypto.randomInt(1000, 9999)}`).trim().toUpperCase();

          const inserted = db.prepare(`
            INSERT INTO PRODUCTS (
              CATEGORY_ID, SKU, NAME, SLUG, ARTISAN_NAME, HERITAGE_ORIGIN, CRAFT_ERA, STORY,
              MATERIAL, DIMENSIONS, PRICE_BDT, COMPARE_AT_BDT, STOCK_QTY, IMAGE_URL, GALLERY_JSON,
              IS_FEATURED, BD_ONLY_PURCHASE, IS_ACTIVE
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          `).run(
            categoryId, sku, name, slug, artisanName, heritageOrigin, craftEra, story,
            material, dimensions, priceBdt, compareAtBdt, stockQty, imageUrl, JSON.stringify([imageUrl]),
            body.isFeatured ? 1 : 0, isActive
          );

          const product = db.prepare(`
            SELECT p.*, c.NAME AS CATEGORY_NAME, c.SLUG AS CATEGORY_SLUG
            FROM PRODUCTS p JOIN PRODUCT_CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
            WHERE p.PRODUCT_ID = ?
          `).get(inserted.lastInsertRowid);
          return sendJson(res, 201, { product });
        }

        if (req.method === 'PATCH' && pathname.startsWith('/api/admin/products/')) {
          const productId = Number(pathname.slice('/api/admin/products/'.length));
          const existing = db.prepare('SELECT * FROM PRODUCTS WHERE PRODUCT_ID = ?').get(productId);
          if (!existing) return sendJson(res, 404, { error: 'Product not found.' });

          const body = await readJsonBody(req);
          const name = body.name !== undefined ? String(body.name).trim() : existing.NAME;
          const categoryId = body.categoryId !== undefined ? Number(body.categoryId) : existing.CATEGORY_ID;
          const priceBdt = body.priceBdt !== undefined ? Number(body.priceBdt) : existing.PRICE_BDT;
          const compareAtBdt = body.compareAtBdt !== undefined ? (body.compareAtBdt ? Number(body.compareAtBdt) : null) : existing.COMPARE_AT_BDT;
          const stockQty = body.stockQty !== undefined ? Math.max(0, Number(body.stockQty)) : existing.STOCK_QTY;
          const heritageOrigin = body.heritageOrigin !== undefined ? String(body.heritageOrigin).trim() : existing.HERITAGE_ORIGIN;
          const artisanName = body.artisanName !== undefined ? String(body.artisanName).trim() : existing.ARTISAN_NAME;
          const imageUrl = body.imageUrl !== undefined ? String(body.imageUrl).trim() : existing.IMAGE_URL;
          const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.IS_ACTIVE;

          db.prepare(`
            UPDATE PRODUCTS
            SET NAME = ?, CATEGORY_ID = ?, PRICE_BDT = ?, COMPARE_AT_BDT = ?, STOCK_QTY = ?,
                HERITAGE_ORIGIN = ?, ARTISAN_NAME = ?, IMAGE_URL = ?, IS_ACTIVE = ?
            WHERE PRODUCT_ID = ?
          `).run(name, categoryId, priceBdt, compareAtBdt, stockQty, heritageOrigin, artisanName, imageUrl, isActive, productId);

          const product = db.prepare(`
            SELECT p.*, c.NAME AS CATEGORY_NAME, c.SLUG AS CATEGORY_SLUG
            FROM PRODUCTS p JOIN PRODUCT_CATEGORIES c ON c.CATEGORY_ID = p.CATEGORY_ID
            WHERE p.PRODUCT_ID = ?
          `).get(productId);
          return sendJson(res, 200, { product });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/products/')) {
          const productId = Number(pathname.slice('/api/admin/products/'.length));
          const existing = db.prepare('SELECT * FROM PRODUCTS WHERE PRODUCT_ID = ?').get(productId);
          if (!existing) return sendJson(res, 404, { error: 'Product not found.' });

          const orderRefs = db.prepare('SELECT COUNT(*) AS cnt FROM ORDER_ITEMS WHERE PRODUCT_ID = ?').get(productId).cnt;
          db.prepare('DELETE FROM CART_ITEMS WHERE PRODUCT_ID = ?').run(productId);
          if (orderRefs > 0) {
            db.prepare('UPDATE PRODUCTS SET IS_ACTIVE = 0 WHERE PRODUCT_ID = ?').run(productId);
            return sendJson(res, 200, {
              deleted: false,
              archived: true,
              message: `${existing.NAME} has existing order history, so it was marked Inactive instead of permanently deleted.`
            });
          }
          db.prepare('DELETE FROM PRODUCTS WHERE PRODUCT_ID = ?').run(productId);
          return sendJson(res, 200, { deleted: true, productId, message: `${existing.NAME} deleted.` });
        }

        if (req.method === 'GET' && pathname === '/api/admin/couriers') {
          const couriers = db.prepare('SELECT * FROM COURIER_SERVICES ORDER BY COURIER_ID ASC').all();
          return sendJson(res, 200, { couriers });
        }

        if (req.method === 'POST' && pathname === '/api/admin/couriers') {
          const body = await readJsonBody(req);
          const name = String(body.name || '').trim();
          const code = String(body.code || name.toUpperCase().replace(/[^A-Z0-9]+/g, '_')).trim();
          const baseChargeBdt = Math.max(0, Number(body.baseChargeBdt ?? 120));
          const supportsCod = body.supportsCod === undefined ? 1 : body.supportsCod ? 1 : 0;
          const isActive = body.isActive === undefined ? 1 : body.isActive ? 1 : 0;

          if (!name) return sendJson(res, 400, { error: 'Courier service name is required.' });
          const dup = db.prepare('SELECT COURIER_ID FROM COURIER_SERVICES WHERE LOWER(NAME) = LOWER(?) OR UPPER(CODE) = UPPER(?)').get(name, code);
          if (dup) return sendJson(res, 409, { error: 'Courier service name or code already exists.' });

          const inserted = db.prepare(`
            INSERT INTO COURIER_SERVICES (NAME, CODE, BASE_CHARGE_BDT, SUPPORTS_COD, IS_ACTIVE)
            VALUES (?, ?, ?, ?, ?)
          `).run(name, code, baseChargeBdt, supportsCod, isActive);
          const courier = db.prepare('SELECT * FROM COURIER_SERVICES WHERE COURIER_ID = ?').get(inserted.lastInsertRowid);
          return sendJson(res, 201, { courier });
        }

        if (req.method === 'PATCH' && pathname.startsWith('/api/admin/couriers/')) {
          const courierId = Number(pathname.slice('/api/admin/couriers/'.length));
          const existing = db.prepare('SELECT * FROM COURIER_SERVICES WHERE COURIER_ID = ?').get(courierId);
          if (!existing) return sendJson(res, 404, { error: 'Courier not found.' });

          const body = await readJsonBody(req);
          const name = body.name !== undefined ? String(body.name).trim() : existing.NAME;
          const baseChargeBdt = body.baseChargeBdt !== undefined ? Math.max(0, Number(body.baseChargeBdt)) : existing.BASE_CHARGE_BDT;
          const supportsCod = body.supportsCod !== undefined ? (body.supportsCod ? 1 : 0) : existing.SUPPORTS_COD;
          const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.IS_ACTIVE;

          db.prepare(`
            UPDATE COURIER_SERVICES
            SET NAME = ?, BASE_CHARGE_BDT = ?, SUPPORTS_COD = ?, IS_ACTIVE = ?, UPDATED_AT = datetime('now')
            WHERE COURIER_ID = ?
          `).run(name, baseChargeBdt, supportsCod, isActive, courierId);
          const courier = db.prepare('SELECT * FROM COURIER_SERVICES WHERE COURIER_ID = ?').get(courierId);
          return sendJson(res, 200, { courier });
        }

        if (req.method === 'DELETE' && pathname.startsWith('/api/admin/couriers/')) {
          const courierId = Number(pathname.slice('/api/admin/couriers/'.length));
          db.prepare('DELETE FROM COURIER_SERVICES WHERE COURIER_ID = ?').run(courierId);
          return sendJson(res, 200, { deleted: true, courierId });
        }

        if (req.method === 'GET' && pathname === '/api/admin/zones') {
          const zones = db.prepare(`
            SELECT z.*, cs.NAME AS COURIER_NAME, cs.CODE AS COURIER_CODE
            FROM DELIVERY_ZONE_POLICIES z
            LEFT JOIN COURIER_SERVICES cs ON cs.COURIER_ID = z.COURIER_ID
            ORDER BY z.DIVISION ASC, z.DISTRICT ASC
          `).all();
          return sendJson(res, 200, { zones });
        }

        if (req.method === 'POST' && pathname === '/api/admin/zones') {
          const body = await readJsonBody(req);
          const division = String(body.division || '').trim();
          const district = String(body.district || '').trim();
          const postalCode = String(body.postalCode || '').trim();
          const courierId = body.courierId ? Number(body.courierId) : null;
          const deliveryChargeBdt = Math.max(0, Number(body.deliveryChargeBdt ?? 120));
          const freeOverBdt = body.freeOverBdt !== undefined && body.freeOverBdt !== '' && body.freeOverBdt !== null ? Number(body.freeOverBdt) : null;
          const policyNote = String(body.policyNote || '').trim() || null;
          const isActive = body.isActive === undefined ? 1 : body.isActive ? 1 : 0;

          if (!BD_DIVISIONS.has(division) || !district || !/^\d{4}$/.test(postalCode)) {
            return sendJson(res, 400, { error: 'Valid Bangladesh division, district, and 4-digit postal code are required.' });
          }

          db.prepare(`
            INSERT INTO DELIVERY_ZONE_POLICIES (
              DIVISION, DISTRICT, POSTAL_CODE, COURIER_ID, DELIVERY_CHARGE_BDT, FREE_OVER_BDT, POLICY_NOTE, IS_ACTIVE, UPDATED_AT
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(DIVISION, DISTRICT) DO UPDATE SET
              POSTAL_CODE = excluded.POSTAL_CODE,
              COURIER_ID = excluded.COURIER_ID,
              DELIVERY_CHARGE_BDT = excluded.DELIVERY_CHARGE_BDT,
              FREE_OVER_BDT = excluded.FREE_OVER_BDT,
              POLICY_NOTE = excluded.POLICY_NOTE,
              IS_ACTIVE = excluded.IS_ACTIVE,
              UPDATED_AT = datetime('now')
          `).run(division, district, postalCode, courierId, deliveryChargeBdt, freeOverBdt, policyNote, isActive);

          const zone = db.prepare(`
            SELECT z.*, cs.NAME AS COURIER_NAME, cs.CODE AS COURIER_CODE
            FROM DELIVERY_ZONE_POLICIES z LEFT JOIN COURIER_SERVICES cs ON cs.COURIER_ID = z.COURIER_ID
            WHERE z.DIVISION = ? AND z.DISTRICT = ?
          `).get(division, district);
          return sendJson(res, 200, { zone });
        }

        if (req.method === 'PATCH' && pathname === '/api/admin/zones/bulk-division') {
          const body = await readJsonBody(req);
          const division = String(body.division || '').trim();
          if (!BD_DIVISIONS.has(division)) {
            return sendJson(res, 400, { error: 'Valid Bangladesh division is required.' });
          }
          if (body.isActive !== undefined) {
            db.prepare("UPDATE DELIVERY_ZONE_POLICIES SET IS_ACTIVE = ?, UPDATED_AT = datetime('now') WHERE DIVISION = ?").run(
              body.isActive ? 1 : 0,
              division
            );
          }
          if (body.courierId !== undefined) {
            db.prepare("UPDATE DELIVERY_ZONE_POLICIES SET COURIER_ID = ?, UPDATED_AT = datetime('now') WHERE DIVISION = ?").run(
              body.courierId ? Number(body.courierId) : null,
              division
            );
          }
          if (body.deliveryChargeBdt !== undefined) {
            db.prepare("UPDATE DELIVERY_ZONE_POLICIES SET DELIVERY_CHARGE_BDT = ?, UPDATED_AT = datetime('now') WHERE DIVISION = ?").run(
              Math.max(0, Number(body.deliveryChargeBdt)),
              division
            );
          }
          const zones = db.prepare(`
            SELECT z.*, cs.NAME AS COURIER_NAME, cs.CODE AS COURIER_CODE
            FROM DELIVERY_ZONE_POLICIES z LEFT JOIN COURIER_SERVICES cs ON cs.COURIER_ID = z.COURIER_ID
            WHERE z.DIVISION = ? ORDER BY z.DISTRICT ASC
          `).all(division);
          return sendJson(res, 200, { zones });
        }

        if (req.method === 'PATCH' && pathname.startsWith('/api/admin/zones/')) {
          const zoneId = Number(pathname.slice('/api/admin/zones/'.length));
          const existing = db.prepare('SELECT * FROM DELIVERY_ZONE_POLICIES WHERE ZONE_ID = ?').get(zoneId);
          if (!existing) return sendJson(res, 404, { error: 'Delivery zone not found.' });

          const body = await readJsonBody(req);
          const postalCode = body.postalCode !== undefined ? String(body.postalCode).trim() : existing.POSTAL_CODE;
          if (!/^\d{4}$/.test(postalCode)) {
            return sendJson(res, 400, { error: 'Postal code must be 4 digits.' });
          }
          const courierId = body.courierId !== undefined ? (body.courierId ? Number(body.courierId) : null) : existing.COURIER_ID;
          const deliveryChargeBdt = body.deliveryChargeBdt !== undefined ? Math.max(0, Number(body.deliveryChargeBdt)) : existing.DELIVERY_CHARGE_BDT;
          const freeOverBdt = body.freeOverBdt !== undefined ? (body.freeOverBdt ? Number(body.freeOverBdt) : null) : existing.FREE_OVER_BDT;
          const policyNote = body.policyNote !== undefined ? (String(body.policyNote).trim() || null) : existing.POLICY_NOTE;
          const isActive = body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.IS_ACTIVE;

          db.prepare(`
            UPDATE DELIVERY_ZONE_POLICIES
            SET POSTAL_CODE = ?, COURIER_ID = ?, DELIVERY_CHARGE_BDT = ?, FREE_OVER_BDT = ?, POLICY_NOTE = ?, IS_ACTIVE = ?, UPDATED_AT = datetime('now')
            WHERE ZONE_ID = ?
          `).run(postalCode, courierId, deliveryChargeBdt, freeOverBdt, policyNote, isActive, zoneId);

          const zone = db.prepare(`
            SELECT z.*, cs.NAME AS COURIER_NAME, cs.CODE AS COURIER_CODE
            FROM DELIVERY_ZONE_POLICIES z LEFT JOIN COURIER_SERVICES cs ON cs.COURIER_ID = z.COURIER_ID
            WHERE z.ZONE_ID = ?
          `).get(zoneId);
          return sendJson(res, 200, { zone });
        }

        if (req.method === 'GET' && pathname === '/api/schema-overview') {
          const tables = TABLE_NAMES.map((tableName) => {
            const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM ${tableName}`).get();
            const cols = db.prepare(`PRAGMA table_info(${tableName})`).all().map((c) => ({
              name: c.name,
              type: c.type,
              pk: Boolean(c.pk),
              notnull: Boolean(c.notnull)
            }));
            const foreignKeys = db.prepare(`PRAGMA foreign_key_list(${tableName})`).all().map((fk) => ({
              from: fk.from,
              table: fk.table,
              to: fk.to
            }));
            return {
              tableName,
              rowCount: countRow.cnt,
              columns: cols,
              foreignKeys
            };
          });
          return sendJson(res, 200, { tables });
        }

        return sendJson(res, 404, { error: 'API route not found.' });
      }

      // Static file serving for storefront UI & generated heritage artwork
      let filePath = pathname === '/' ? '/index.html' : pathname;
      filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, '');
      let fullPath = path.join(PUBLIC_DIR, filePath);

      if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        fullPath = path.join(PUBLIC_DIR, 'index.html');
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    } catch (err) {
      sendJson(res, 500, { error: err.message || 'Internal server error' });
    }
  });

  return { server, db };
}

if (require.main === module) {
  const { server } = createApp();
  server.listen(PORT, () => {
    console.log(`Bangla Heritage Storefront running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
