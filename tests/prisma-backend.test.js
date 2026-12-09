const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../backend-prisma/src/server');

function createMockPrisma() {
  let nextSessionId = 1;
  let nextOtpId = 1;
  let nextUserId = 1;
  const sessions = [];
  const otps = [];
  const users = [];
  const categories = [
    {
      categoryId: 1,
      name: 'Agro Herbs & Fresh Botanicals',
      slug: 'agro-herbs-botanicals',
      originRegion: 'Gazipur, Bogura & Chattogram Hills',
      description: 'Botanical leaves and roots.',
      imageUrl: '/images/dried-moringa-leaves.jpg',
      displayOrder: 7,
      isActive: 1,
      createdAt: new Date(),
      _count: { products: 1 }
    }
  ];
  const products = [
    {
      productId: 1,
      categoryId: 1,
      sku: 'HRT-AGR-009',
      name: 'Dried Moringa Leaves',
      slug: 'dried-moringa-leaves',
      artisanName: 'Barendra Green Agro Collective',
      heritageOrigin: 'Shibganj, Bogura',
      craftEra: 'Traditional Sajna Harvest',
      story: 'Shade-dried moringa leaves.',
      material: '100% moringa leaves',
      dimensions: '250g pouch',
      priceBdt: 480,
      compareAtBdt: 580,
      stockQty: 10,
      imageUrl: '/images/dried-moringa-leaves.jpg',
      galleryJson: '["/images/dried-moringa-leaves.jpg"]',
      isFeatured: 1,
      bdOnlyPurchase: 1,
      isActive: 1,
      createdAt: new Date(),
      category: categories[0]
    }
  ];

  return {
    appUser: {
      findUnique: async ({ where }) => users.find((u) => (where.email ? u.email === where.email : u.userId === where.userId)) || null,
      findFirst: async ({ where }) => users.find((u) => u.email === where.email && u.isActive === where.isActive) || null,
      create: async ({ data }) => {
        const u = { userId: nextUserId++, isActive: 1, createdAt: new Date(), updatedAt: new Date(), ...data };
        users.push(u);
        return u;
      },
      update: async ({ where, data }) => {
        const u = users.find((x) => x.userId === where.userId);
        Object.assign(u, data);
        return u;
      },
      count: async () => users.length
    },
    userSession: {
      findFirst: async ({ where }) =>
        sessions.find(
          (s) =>
            s.sessionToken === where.sessionToken &&
            s.isRevoked === where.isRevoked &&
            s.expiresAt > where.expiresAt.gt
        ) || null,
      create: async ({ data }) => {
        const s = {
          sessionId: nextSessionId++,
          userId: null,
          otpVerified: 0,
          emailVerified: 0,
          phoneVerified: 0,
          isRevoked: 0,
          ...data
        };
        sessions.push(s);
        return s;
      },
      update: async ({ where, data }) => {
        const s = sessions.find((x) => x.sessionId === where.sessionId);
        Object.assign(s, data);
        return s;
      },
      count: async () => sessions.length
    },
    otpVerification: {
      updateMany: async ({ where, data }) => {
        for (const o of otps) {
          if (o.sessionId === where.sessionId && o.status === where.status) Object.assign(o, data);
        }
      },
      create: async ({ data }) => {
        const o = { otpId: nextOtpId++, emailVerified: 0, phoneVerified: 0, attempts: 0, maxAttempts: 5, status: 'PENDING', ...data };
        otps.push(o);
        return o;
      },
      findFirst: async ({ where }) => otps.find((o) => o.otpId === where.otpId && o.sessionId === where.sessionId) || null,
      update: async ({ where, data }) => {
        const o = otps.find((x) => x.otpId === where.otpId);
        Object.assign(o, data);
        return o;
      },
      count: async () => otps.length
    },
    userAddress: {
      updateMany: async () => {},
      findMany: async () => [],
      count: async () => 0
    },
    productCategory: {
      findMany: async () => categories,
      count: async () => categories.length
    },
    product: {
      findMany: async () => products,
      findFirst: async ({ where }) => products.find((p) => p.slug === where.slug) || null,
      count: async () => products.length
    },
    shoppingCart: {
      findFirst: async () => null,
      updateMany: async () => {},
      count: async () => 0
    },
    cartItem: { count: async () => 0 },
    order: {
      findMany: async () => [],
      updateMany: async () => {},
      count: async () => 0
    },
    orderItem: { count: async () => 0 },
    paymentTransaction: { updateMany: async () => {}, count: async () => 0 },
    courierService: { count: async () => 4 },
    deliveryZonePolicy: { count: async () => 64 }
  };
}

test('Prisma Express backend serves health, OTP flow, BD restriction, and 13-table schema overview', async () => {
  const { app } = createApp(createMockPrisma());
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const health = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.equal(health.ok, true);
    assert.equal(health.database, 'PostgreSQL + Prisma ORM');

    const schema = await (await fetch(`${baseUrl}/api/schema-overview`)).json();
    assert.equal(schema.tables.length, 13);

    const sessionRes = await fetch(`${baseUrl}/api/session?country=US`);
    const session = await sessionRes.json();
    assert.equal(session.otpVerified, false);
    assert.equal(session.canPurchase, false);

    const headers = { 'Content-Type': 'application/json', 'X-Session-Token': session.sessionToken };

    const blockedCart = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ productId: 1, quantity: 1 })
    });
    assert.equal(blockedCart.status, 403);

    const otpReq = await (
      await fetch(`${baseUrl}/api/auth/otp/request`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fullName: 'Shammi Akter',
          email: 'shammi@heritage.bd',
          phone: '01711223344',
          countryCode: 'BD'
        })
      })
    ).json();
    assert.ok(otpReq.challengeId);

    const verified = await (
      await fetch(`${baseUrl}/api/auth/otp/verify`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          challengeId: otpReq.challengeId,
          emailOtp: otpReq.devOtpPreview.emailOtp,
          phoneOtp: otpReq.devOtpPreview.phoneOtp
        })
      })
    ).json();
    assert.equal(verified.verificationComplete, true);
    assert.equal(verified.otpVerified, true);
    assert.equal(verified.user.EMAIL, 'shammi@heritage.bd');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
