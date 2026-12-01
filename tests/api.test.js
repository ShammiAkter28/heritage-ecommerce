const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server');

async function startTestServer() {
  const { server, db } = createApp(':memory:');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    db,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      })
  };
}

test('All 11 required tables exist and seed heritage data', async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/schema-overview`);
    assert.equal(res.status, 200);
    const data = await res.json();
    const names = data.tables.map((t) => t.tableName);
    assert.deepEqual(names, [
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
      'PAYMENT_TRANSACTIONS'
    ]);

    const productsRes = await fetch(`${ctx.baseUrl}/api/products`);
    assert.equal(productsRes.status, 200);
    const productsData = await productsRes.json();
    assert.ok(productsData.products.length >= 16);

    const catRes = await fetch(`${ctx.baseUrl}/api/categories`);
    assert.equal(catRes.status, 200);
    const catData = await catRes.json();
    const catSlugs = catData.categories.map((c) => c.SLUG);
    assert.ok(catSlugs.includes('agro-herbs-botanicals'));
    assert.ok(catSlugs.includes('agro-botanical-powders'));

    const productNames = productsData.products.map((p) => p.NAME);
    for (const expectedName of [
      'Dried Moringa Leaves',
      'Moringa Powder',
      'Dried Henna Leaves',
      'Henna Powder',
      'Aloe Vera Leaf',
      'Fresh Turmeric',
      'Turmeric Powder',
      'Beetroot Powder'
    ]) {
      assert.ok(productNames.includes(expectedName), `Missing product: ${expectedName}`);
    }

    // Verify all ERD foreign key relationships exist
    const fkByTable = Object.fromEntries(data.tables.map((t) => [t.tableName, t.foreignKeys]));
    assert.ok(fkByTable.USER_SESSIONS.some((fk) => fk.from === 'USER_ID' && fk.table === 'APP_USERS'));
    assert.ok(fkByTable.OTP_VERIFICATIONS.some((fk) => fk.from === 'SESSION_ID' && fk.table === 'USER_SESSIONS'));
    assert.ok(fkByTable.OTP_VERIFICATIONS.some((fk) => fk.from === 'USER_ID' && fk.table === 'APP_USERS'));
    assert.ok(fkByTable.USER_ADDRESSES.some((fk) => fk.from === 'USER_ID' && fk.table === 'APP_USERS'));
    assert.ok(fkByTable.SHOPPING_CARTS.some((fk) => fk.from === 'USER_ID' && fk.table === 'APP_USERS'));
    assert.ok(fkByTable.CART_ITEMS.some((fk) => fk.from === 'CART_ID' && fk.table === 'SHOPPING_CARTS'));
    assert.ok(fkByTable.CART_ITEMS.some((fk) => fk.from === 'PRODUCT_ID' && fk.table === 'PRODUCTS'));
    assert.ok(fkByTable.PRODUCTS.some((fk) => fk.from === 'CATEGORY_ID' && fk.table === 'PRODUCT_CATEGORIES'));
    assert.ok(fkByTable.ORDERS.some((fk) => fk.from === 'USER_ID' && fk.table === 'APP_USERS'));
    assert.ok(fkByTable.ORDERS.some((fk) => fk.from === 'ADDRESS_ID' && fk.table === 'USER_ADDRESSES'));
    assert.ok(fkByTable.ORDER_ITEMS.some((fk) => fk.from === 'ORDER_ID' && fk.table === 'ORDERS'));
    assert.ok(fkByTable.ORDER_ITEMS.some((fk) => fk.from === 'PRODUCT_ID' && fk.table === 'PRODUCTS'));
    assert.ok(fkByTable.PAYMENT_TRANSACTIONS.some((fk) => fk.from === 'ORDER_ID' && fk.table === 'ORDERS'));
    assert.ok(fkByTable.PAYMENT_TRANSACTIONS.some((fk) => fk.from === 'USER_ID' && fk.table === 'APP_USERS'));
  } finally {
    await ctx.close();
  }
});

test('Worldwide visitor can browse freely, but Add to Cart and Checkout are blocked outside BD', async () => {
  const ctx = await startTestServer();
  try {
    // Start session as a visitor from United States (US)
    const sessionRes = await fetch(`${ctx.baseUrl}/api/session?country=US`);
    assert.equal(sessionRes.status, 200);
    const sessionData = await sessionRes.json();
    assert.equal(sessionData.countryCode, 'US');
    assert.equal(sessionData.canPurchase, false);

    const headers = {
      'Content-Type': 'application/json',
      'X-Session-Token': sessionData.sessionToken
    };

    // Worldwide browsing works
    const browseRes = await fetch(`${ctx.baseUrl}/api/products`, { headers });
    assert.equal(browseRes.status, 200);
    const { products } = await browseRes.json();
    assert.ok(products.length > 0);

    // Add to cart blocked for US visitor
    const addRes = await fetch(`${ctx.baseUrl}/api/cart/items`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ productId: products[0].PRODUCT_ID, quantity: 1 })
    });
    assert.equal(addRes.status, 403);
    const addErr = await addRes.json();
    assert.equal(addErr.code, 'BD_ONLY_RESTRICTION');

    // Address creation blocked for US visitor
    const addrRes = await fetch(`${ctx.baseUrl}/api/addresses`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        countryCode: 'US',
        recipientName: 'John Doe',
        phone: '01711223344',
        division: 'Dhaka',
        district: 'Dhaka',
        postalCode: '1212',
        streetAddress: '123 Main St'
      })
    });
    assert.equal(addrRes.status, 403);
  } finally {
    await ctx.close();
  }
});

test('BD visitor can register, add to cart, checkout via bKash, and create ORDERS + PAYMENT_TRANSACTIONS', async () => {
  const ctx = await startTestServer();
  try {
    const sessionRes = await fetch(`${ctx.baseUrl}/api/session?country=BD`);
    const sessionData = await sessionRes.json();
    assert.equal(sessionData.countryCode, 'BD');
    assert.equal(sessionData.canPurchase, true);

    const headers = {
      'Content-Type': 'application/json',
      'X-Session-Token': sessionData.sessionToken
    };

    // Register a new BD customer in APP_USERS
    const regRes = await fetch(`${ctx.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: 'Nusrat Jahan',
        email: 'nusrat@example.bd',
        phone: '01811223344',
        password: 'securepassword'
      })
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.equal(regData.user.EMAIL, 'nusrat@example.bd');

    // Fetch products and add first item to SHOPPING_CARTS / CART_ITEMS
    const { products } = await (await fetch(`${ctx.baseUrl}/api/products`, { headers })).json();
    const targetProduct = products[0];
    const initialStock = targetProduct.STOCK_QTY;

    const addRes = await fetch(`${ctx.baseUrl}/api/cart/items`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ productId: targetProduct.PRODUCT_ID, quantity: 1 })
    });
    assert.equal(addRes.status, 200);
    const addData = await addRes.json();
    assert.equal(addData.cart.itemCount, 1);

    // Reject checkout if deliveryCountryCode is not BD
    const nonBdCheckoutRes = await fetch(`${ctx.baseUrl}/api/checkout`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        deliveryCountryCode: 'GB',
        paymentMethod: 'BKASH',
        payerPhone: '01811223344',
        address: {
          countryCode: 'GB',
          recipientName: 'Nusrat Jahan',
          phone: '01811223344',
          division: 'Dhaka',
          district: 'Dhaka',
          postalCode: '1212',
          streetAddress: 'London Street'
        }
      })
    });
    assert.equal(nonBdCheckoutRes.status, 403);

    // Complete valid BD checkout
    const checkoutRes = await fetch(`${ctx.baseUrl}/api/checkout`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        deliveryCountryCode: 'BD',
        paymentMethod: 'BKASH',
        payerPhone: '01811223344',
        address: {
          countryCode: 'BD',
          recipientName: 'Nusrat Jahan',
          phone: '01811223344',
          division: 'Dhaka',
          district: 'Dhaka',
          postalCode: '1207',
          streetAddress: 'House 22, Road 9/A, Dhanmondi'
        }
      })
    });
    assert.equal(checkoutRes.status, 201);
    const checkoutData = await checkoutRes.json();
    assert.equal(checkoutData.order.DELIVERY_COUNTRY_CODE, 'BD');
    assert.equal(checkoutData.order.CURRENCY, 'BDT');
    assert.equal(checkoutData.transaction.PAYMENT_METHOD, 'BKASH');
    assert.equal(checkoutData.transaction.PAYMENT_STATUS, 'PAID');
    assert.equal(checkoutData.items.length, 1);

    // Verify stock was decremented in PRODUCTS and cart was cleared
    const updatedProd = await (await fetch(`${ctx.baseUrl}/api/products/${targetProduct.SLUG}`, { headers })).json();
    assert.equal(updatedProd.product.STOCK_QTY, initialStock - 1);

    const cartAfter = await (await fetch(`${ctx.baseUrl}/api/cart`, { headers })).json();
    assert.equal(cartAfter.itemCount, 0);

    // Verify orders endpoint returns the new order
    const ordersRes = await fetch(`${ctx.baseUrl}/api/orders`, { headers });
    const ordersData = await ordersRes.json();
    assert.equal(ordersData.orders.length, 1);
    assert.equal(ordersData.orders[0].ORDER_NUMBER, checkoutData.order.ORDER_NUMBER);
    assert.equal(ordersData.orders[0].USER_ID, regData.user.USER_ID);

    // Verify USER_SESSIONS login & token revocation tracking
    const sessionRowBeforeLogout = ctx.db
      .prepare('SELECT * FROM USER_SESSIONS WHERE SESSION_TOKEN = ?')
      .get(sessionData.sessionToken);
    assert.equal(sessionRowBeforeLogout.USER_ID, regData.user.USER_ID);
    assert.ok(sessionRowBeforeLogout.LOGIN_AT);
    assert.equal(sessionRowBeforeLogout.IS_REVOKED, 0);

    const logoutRes = await fetch(`${ctx.baseUrl}/api/auth/logout`, { method: 'POST', headers });
    assert.equal(logoutRes.status, 200);
    const logoutData = await logoutRes.json();
    assert.equal(logoutData.user, null);
    assert.notEqual(logoutData.sessionToken, sessionData.sessionToken);

    const revokedRow = ctx.db
      .prepare('SELECT IS_REVOKED FROM USER_SESSIONS WHERE SESSION_TOKEN = ?')
      .get(sessionData.sessionToken);
    assert.equal(revokedRow.IS_REVOKED, 1);
  } finally {
    await ctx.close();
  }
});

test('Visitor starts with Email & Phone OTP verification before entering verified session', async () => {
  const ctx = await startTestServer();
  try {
    const sessionRes = await fetch(`${ctx.baseUrl}/api/session?country=BD`);
    assert.equal(sessionRes.status, 200);
    const sessionData = await sessionRes.json();
    assert.equal(sessionData.otpVerified, false);
    assert.equal(sessionData.emailVerified, false);
    assert.equal(sessionData.phoneVerified, false);

    const headers = {
      'Content-Type': 'application/json',
      'X-Session-Token': sessionData.sessionToken
    };

    // Reject invalid BD mobile number
    const badPhoneRes = await fetch(`${ctx.baseUrl}/api/auth/otp/request`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: 'Tariqul Islam',
        email: 'tariqul@heritage.bd',
        phone: '12345',
        countryCode: 'BD'
      })
    });
    assert.equal(badPhoneRes.status, 400);

    // Request Email + Phone OTPs
    const otpReqRes = await fetch(`${ctx.baseUrl}/api/auth/otp/request`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fullName: 'Tariqul Islam',
        email: 'tariqul@heritage.bd',
        phone: '+8801712345678',
        countryCode: 'BD'
      })
    });
    assert.equal(otpReqRes.status, 200);
    const otpReqData = await otpReqRes.json();
    assert.ok(otpReqData.challengeId);
    assert.equal(otpReqData.phone, '01712345678');
    assert.match(otpReqData.devOtpPreview.emailOtp, /^\d{6}$/);
    assert.match(otpReqData.devOtpPreview.phoneOtp, /^\d{6}$/);

    // Reject wrong email OTP while preserving valid phone OTP verification
    const wrongOtpRes = await fetch(`${ctx.baseUrl}/api/auth/otp/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        challengeId: otpReqData.challengeId,
        emailOtp: '000000',
        phoneOtp: otpReqData.devOtpPreview.phoneOtp
      })
    });
    assert.equal(wrongOtpRes.status, 400);
    const wrongOtpErr = await wrongOtpRes.json();
    assert.equal(wrongOtpErr.channelStatus.emailVerified, false);
    assert.equal(wrongOtpErr.channelStatus.phoneVerified, true);
    assert.equal(wrongOtpErr.attemptsRemaining, 4);

    // Complete verification with correct Email OTP
    const verifyRes = await fetch(`${ctx.baseUrl}/api/auth/otp/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        challengeId: otpReqData.challengeId,
        emailOtp: otpReqData.devOtpPreview.emailOtp
      })
    });
    assert.equal(verifyRes.status, 200);
    const verifiedSession = await verifyRes.json();
    assert.equal(verifiedSession.verificationComplete, true);
    assert.equal(verifiedSession.otpVerified, true);
    assert.equal(verifiedSession.emailVerified, true);
    assert.equal(verifiedSession.phoneVerified, true);
    assert.equal(verifiedSession.user.EMAIL, 'tariqul@heritage.bd');
    assert.equal(verifiedSession.user.PHONE, '01712345678');
    assert.equal(verifiedSession.user.EMAIL_VERIFIED, 1);
    assert.equal(verifiedSession.user.PHONE_VERIFIED, 1);

    // Logout resets to fresh unverified session
    const logoutRes = await fetch(`${ctx.baseUrl}/api/auth/logout`, { method: 'POST', headers });
    assert.equal(logoutRes.status, 200);
    const freshSession = await logoutRes.json();
    assert.equal(freshSession.otpVerified, false);
    assert.equal(freshSession.user, null);
  } finally {
    await ctx.close();
  }
});
