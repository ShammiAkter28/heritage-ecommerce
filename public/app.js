const state = {
  session: null,
  categories: [],
  products: [],
  cart: { items: [], itemCount: 0, subtotalBdt: 0, canPurchase: true },
  activeCraftCategory: 'all',
  activeHerbsCategory: 'all',
  searchQuery: '',
  selectedPayment: 'BKASH',
  otpChallenge: null,
  otpChannelStatus: { emailVerified: false, phoneVerified: false },
  otpSecondsLeft: 0,
  otpTimerHandle: null
};

const HERBS_CATEGORY_SLUGS = new Set(['agro-herbs-botanicals', 'agro-botanical-powders']);

function isHerbsCategory(slug) {
  const normalized = String(slug || '').toLowerCase();
  return HERBS_CATEGORY_SLUGS.has(normalized) || normalized.startsWith('agro-');
}

const CURRENCY_RATES = {
  BDT: { symbol: '৳', rate: 1 },
  USD: { symbol: '$', rate: 1 / 119.5 },
  GBP: { symbol: '£', rate: 1 / 151.0 },
  EUR: { symbol: '€', rate: 1 / 129.0 }
};

function formatBdt(amount) {
  return `৳ ${Number(amount || 0).toLocaleString('en-BD')}`;
}

function formatReferencePrice(bdt, currencyCode) {
  if (!currencyCode || currencyCode === 'BDT') {
    const usd = Math.round(Number(bdt || 0) * CURRENCY_RATES.USD.rate);
    return `≈ $${usd.toLocaleString('en-US')} USD ref.`;
  }
  const meta = CURRENCY_RATES[currencyCode] || CURRENCY_RATES.USD;
  const converted = Math.round(Number(bdt || 0) * meta.rate);
  return `≈ ${meta.symbol}${converted.toLocaleString('en-US')} ${currencyCode} ref.`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function showToast(message, isError = false) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = `toast${isError ? ' error' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function renderSessionUi() {
  const s = state.session;
  if (!s) return;

  const otpGate = document.getElementById('otpGatePage');
  const storefront = document.getElementById('storefrontShell');
  const otpRegionSelect = document.getElementById('otpRegionSelect');
  if (otpRegionSelect) otpRegionSelect.value = s.countryCode;

  if (!s.otpVerified) {
    otpGate.classList.remove('hidden');
    storefront.classList.add('hidden');
  } else {
    otpGate.classList.add('hidden');
    storefront.classList.remove('hidden');
  }

  const isBd = s.canPurchase;
  const otpPhoneLabel = document.getElementById('otpPhoneLabel');
  const otpPhoneInput = document.getElementById('otpPhone');
  if (otpPhoneLabel && otpPhoneInput && !state.otpChallenge) {
    otpPhoneLabel.textContent = isBd ? 'Bangladesh Phone No.' : 'Phone No. (BD or International)';
    otpPhoneInput.placeholder = isBd ? '017XXXXXXXX or +88017XXXXXXXX' : '+14155550199 or 017XXXXXXXX';
  }
  const regionSelect = document.getElementById('regionSelect');
  regionSelect.value = s.countryCode;

  const dot = document.getElementById('policyDot');
  const heroPill = document.getElementById('heroRegionPill');
  const noticeBar = document.getElementById('nonBdNoticeBar');
  const noticeCode = document.getElementById('noticeCountryCode');
  const cartPolicySub = document.getElementById('cartPolicySub');

  if (isBd) {
    dot.classList.remove('restricted');
    heroPill.classList.remove('worldwide-locked');
    heroPill.textContent = '🇧🇩 Bangladesh (BD) Detected · Add to Cart & Checkout Active (BDT ৳)';
    noticeBar.classList.add('hidden');
    cartPolicySub.textContent = 'Bangladesh (BD) Delivery Cart · BDT Checkout Active';
  } else {
    dot.classList.add('restricted');
    heroPill.classList.add('worldwide-locked');
    heroPill.textContent = `🌍 Worldwide Showcase (${s.countryName}) · Browse Free · Purchase BD Only`;
    noticeBar.classList.remove('hidden');
    noticeCode.textContent = `${s.countryName} (${s.countryCode})`;
    cartPolicySub.textContent = `Locked in ${s.countryCode} Mode · Switch to BD to Modify or Checkout`;
  }

  const authBtn = document.getElementById('authBtn');
  authBtn.textContent = s.user
    ? `${s.emailVerified && s.phoneVerified ? '✓ ' : ''}${s.user.FULL_NAME.split(' ')[0]}`
    : 'Sign In';

  document.getElementById('cartBadge').textContent = String(s.cartSummary?.itemCount ?? state.cart.itemCount ?? 0);
}

function renderBlockPills(pillsEl, categories, activeSlug, allLabel, onSelect) {
  if (!pillsEl) return;
  const totalInBlock = categories.reduce((sum, c) => sum + Number(c.PRODUCT_COUNT || 0), 0);
  const pills = [
    `<button type="button" class="pill ${activeSlug === 'all' ? 'active' : ''}" data-slug="all">${escapeHtml(allLabel)} (${totalInBlock})</button>`
  ];
  for (const cat of categories) {
    const active = activeSlug === cat.SLUG ? 'active' : '';
    pills.push(
      `<button type="button" class="pill ${active}" data-slug="${escapeHtml(cat.SLUG)}">${escapeHtml(cat.NAME)} (${cat.PRODUCT_COUNT})</button>`
    );
  }
  pillsEl.innerHTML = pills.join('');
  pillsEl.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => onSelect(btn.dataset.slug));
  });
}

function renderCategories() {
  const craftPillsEl = document.getElementById('craftCategoryPills');
  const herbsPillsEl = document.getElementById('herbsCategoryPills');
  const originsEl = document.getElementById('originsGrid');
  const metricEl = document.getElementById('categoryMetricCount');
  if (metricEl && state.categories.length > 0) {
    metricEl.textContent = String(state.categories.length);
  }

  const craftCategories = state.categories.filter((c) => !isHerbsCategory(c.SLUG));
  const herbsCategories = state.categories.filter((c) => isHerbsCategory(c.SLUG));

  renderBlockPills(craftPillsEl, craftCategories, state.activeCraftCategory, 'All Crafts', (slug) => {
    state.activeCraftCategory = slug;
    renderCategories();
    renderProducts();
  });

  renderBlockPills(
    herbsPillsEl,
    herbsCategories,
    state.activeHerbsCategory,
    'All Herbs & Botanicals',
    (slug) => {
      state.activeHerbsCategory = slug;
      renderCategories();
      renderProducts();
    }
  );

  originsEl.innerHTML = state.categories
    .map(
      (cat) => `
      <article class="origin-card">
        <div class="origin-region">${escapeHtml(cat.ORIGIN_REGION)}</div>
        <h3>${escapeHtml(cat.NAME)}</h3>
        <p>${escapeHtml(cat.DESCRIPTION)}</p>
      </article>
    `
    )
    .join('');
}

function renderProductBlock(grid, options) {
  const { products, variant, artisanPrefix, inspectLabel, emptyMessage, countEl, jumpCountEl } = options;
  const isBd = Boolean(state.session?.canPurchase);
  const viewCurr = state.session?.viewCurrency || 'BDT';

  if (countEl) {
    countEl.textContent = `Showing ${products.length} ${products.length === 1 ? 'item' : 'items'}`;
  }
  if (jumpCountEl) {
    jumpCountEl.textContent = String(products.length);
  }
  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = `<div class="loading-state">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  grid.innerHTML = products
    .map((p) => {
      const compareHtml = p.COMPARE_AT_BDT
        ? `<span class="price-compare">${formatBdt(p.COMPARE_AT_BDT)}</span>`
        : '';
      const addLabel = p.STOCK_QTY < 1 ? 'Sold Out' : isBd ? 'Add to Cart' : 'BD Purchase Only';
      const lockedClass = isBd ? '' : 'locked';

      return `
        <article class="product-card product-card--${variant}" data-product-id="${p.PRODUCT_ID}">
          <div class="product-media">
            <img src="${escapeHtml(p.IMAGE_URL)}" alt="${escapeHtml(p.NAME)}" loading="lazy" />
            <span class="origin-badge">${escapeHtml(p.HERITAGE_ORIGIN)}</span>
            <span class="bd-tag">BD Delivery Only</span>
          </div>
          <div class="product-body">
            <div class="product-category">${escapeHtml(p.CATEGORY_NAME)} · ${escapeHtml(p.CRAFT_ERA)}</div>
            <h4 class="product-title">${escapeHtml(p.NAME)}</h4>
            <div class="product-artisan">${escapeHtml(artisanPrefix)} ${escapeHtml(p.ARTISAN_NAME)}</div>
            <div class="product-price-row">
              <div>
                <span class="price-bdt">${formatBdt(p.PRICE_BDT)}</span>
                ${compareHtml}
              </div>
              <span class="price-ref">${formatReferencePrice(p.PRICE_BDT, viewCurr)}</span>
            </div>
            <div class="product-actions">
              <button type="button" class="btn-card-view" data-action="inspect" data-slug="${escapeHtml(p.SLUG)}">
                ${escapeHtml(inspectLabel)}
              </button>
              <button
                type="button"
                class="btn-card-cart ${lockedClass}"
                data-action="add-cart"
                data-product-id="${p.PRODUCT_ID}"
                ${p.STOCK_QTY < 1 ? 'disabled' : ''}
              >
                ${addLabel}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-action="inspect"]').forEach((btn) => {
    btn.addEventListener('click', () => openProductModal(btn.dataset.slug));
  });
  grid.querySelectorAll('[data-action="add-cart"]').forEach((btn) => {
    btn.addEventListener('click', () => handleAddToCart(Number(btn.dataset.productId)));
  });
}

function renderProducts() {
  const craftProducts = state.products.filter(
    (p) =>
      !isHerbsCategory(p.CATEGORY_SLUG) &&
      (state.activeCraftCategory === 'all' || p.CATEGORY_SLUG === state.activeCraftCategory)
  );
  const herbsProducts = state.products.filter(
    (p) =>
      isHerbsCategory(p.CATEGORY_SLUG) &&
      (state.activeHerbsCategory === 'all' || p.CATEGORY_SLUG === state.activeHerbsCategory)
  );

  renderProductBlock(document.getElementById('craftProductGrid'), {
    products: craftProducts,
    variant: 'craft',
    artisanPrefix: 'Crafted by',
    inspectLabel: 'Craft Story',
    emptyMessage: 'No heritage craft pieces matched your filter.',
    countEl: document.getElementById('craftCountPill'),
    jumpCountEl: document.getElementById('craftJumpCount')
  });

  renderProductBlock(document.getElementById('herbsProductGrid'), {
    products: herbsProducts,
    variant: 'herbs',
    artisanPrefix: 'Harvested / Milled by',
    inspectLabel: 'Botanical Story',
    emptyMessage: 'No herbs or botanical products matched your filter.',
    countEl: document.getElementById('herbsCountPill'),
    jumpCountEl: document.getElementById('herbsJumpCount')
  });
}

async function openProductModal(slug) {
  try {
    const { product: p } = await apiFetch(`/api/products/${encodeURIComponent(slug)}`);
    const isBd = Boolean(state.session?.canPurchase);
    const viewCurr = state.session?.viewCurrency || 'BDT';

    document.getElementById('productModalContent').innerHTML = `
      <div class="detail-grid">
        <div>
          <img class="detail-img" src="${escapeHtml(p.IMAGE_URL)}" alt="${escapeHtml(p.NAME)}" />
        </div>
        <div>
          <div class="product-category">${escapeHtml(p.CATEGORY_NAME)} · ${escapeHtml(p.SKU)}</div>
          <h2 style="font-family:var(--font-serif); margin:6px 0 10px; font-size:2rem; line-height:1.15;">
            ${escapeHtml(p.NAME)}
          </h2>
          <div style="display:flex; align-items:baseline; gap:12px; margin-bottom:12px;">
            <strong class="price-bdt" style="font-size:1.4rem;">${formatBdt(p.PRICE_BDT)}</strong>
            <span class="price-ref">${formatReferencePrice(p.PRICE_BDT, viewCurr)}</span>
          </div>
          <p style="margin:0 0 12px; color:var(--ink-muted);">${escapeHtml(p.STORY)}</p>
          <div class="detail-meta-list">
            <div><strong>Artisan / Guild:</strong> ${escapeHtml(p.ARTISAN_NAME)}</div>
            <div><strong>Origin:</strong> ${escapeHtml(p.HERITAGE_ORIGIN)}</div>
            <div><strong>Heritage Era:</strong> ${escapeHtml(p.CRAFT_ERA)}</div>
            <div><strong>Material:</strong> ${escapeHtml(p.MATERIAL)}</div>
            <div><strong>Dimensions:</strong> ${escapeHtml(p.DIMENSIONS)}</div>
            <div><strong>Atelier Stock:</strong> ${p.STOCK_QTY} authentic piece(s)</div>
            <div><strong>Fulfillment Policy:</strong> Worldwide Viewing · Add to Cart &amp; Purchase in Bangladesh (BD) Only</div>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn-primary" id="modalAddToCartBtn">
              ${isBd ? 'Add to Bangladesh Cart' : 'BD Purchase Only (See Policy)'}
            </button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('modalAddToCartBtn').addEventListener('click', async () => {
      await handleAddToCart(p.PRODUCT_ID);
    });
    openModal('productModalBackdrop');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleAddToCart(productId) {
  if (!state.session?.canPurchase) {
    document.getElementById('bdGateMessage').innerHTML = `
      Your session is currently browsing from <strong>${escapeHtml(state.session.countryName)} (${escapeHtml(state.session.countryCode)})</strong>.
      Worldwide visitors can admire every Bangladeshi heritage item freely, while <strong>Add to Cart and Product Purchase are exclusively available inside Bangladesh (BD)</strong>.
    `;
    openModal('bdGateModalBackdrop');
    return;
  }

  try {
    const res = await apiFetch('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity: 1, countryCode: state.session.countryCode })
    });
    state.cart = res.cart;
    if (state.session) {
      state.session.cartSummary = {
        itemCount: res.cart.itemCount,
        subtotalBdt: res.cart.subtotalBdt
      };
    }
    renderSessionUi();
    showToast(res.message || 'Added to Bangladesh cart.');
  } catch (err) {
    if (err.data?.code === 'BD_ONLY_RESTRICTION') {
      openModal('bdGateModalBackdrop');
    } else {
      showToast(err.message, true);
    }
  }
}

async function loadCartAndRender() {
  const data = await apiFetch('/api/cart');
  state.cart = data;
  if (state.session) {
    state.session.cartSummary = { itemCount: data.itemCount, subtotalBdt: data.subtotalBdt };
  }
  renderSessionUi();
  renderCartDrawer();
}

function renderCartDrawer() {
  const body = document.getElementById('cartBody');
  const footer = document.getElementById('cartFooter');
  const isBd = Boolean(state.session?.canPurchase);
  const items = state.cart.items || [];

  if (items.length === 0) {
    body.innerHTML = `
      <div style="text-align:center; padding:40px 12px; color:var(--ink-muted);">
        <p style="font-size:1rem; margin-bottom:8px;">Your heritage cart is empty.</p>
        <p style="font-size:0.85rem;">${
          isBd
            ? 'Select handcrafted pieces from the archive to reserve them for Bangladesh delivery.'
            : 'You are in Worldwide Showcase mode. Switch to Bangladesh (BD) to add pieces and checkout.'
        }</p>
      </div>
    `;
    footer.innerHTML = '';
    return;
  }

  body.innerHTML = items
    .map(
      (item) => `
      <div class="cart-item">
        <img src="${escapeHtml(item.IMAGE_URL)}" alt="${escapeHtml(item.NAME)}" />
        <div>
          <div class="cart-item-title">${escapeHtml(item.NAME)}</div>
          <div class="cart-item-meta">${escapeHtml(item.HERITAGE_ORIGIN)} · ${formatBdt(item.CURRENT_PRICE_BDT)}</div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div class="qty-controls">
              <button type="button" data-qty-id="${item.CART_ITEM_ID}" data-next="${item.QUANTITY - 1}" ${!isBd ? 'disabled' : ''}>-</button>
              <span>${item.QUANTITY}</span>
              <button type="button" data-qty-id="${item.CART_ITEM_ID}" data-next="${item.QUANTITY + 1}" ${!isBd ? 'disabled' : ''}>+</button>
            </div>
            <button type="button" class="link-btn" style="font-size:0.8rem; color:var(--terracotta);" data-del-id="${item.CART_ITEM_ID}" ${!isBd ? 'disabled' : ''}>
              Remove
            </button>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  body.querySelectorAll('[data-qty-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/api/cart/items/${btn.dataset.qtyId}`, {
          method: 'PATCH',
          body: JSON.stringify({ quantity: Number(btn.dataset.next) })
        });
        await loadCartAndRender();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  body.querySelectorAll('[data-del-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`/api/cart/items/${btn.dataset.delId}`, { method: 'DELETE' });
        await loadCartAndRender();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  const dhakaShip = state.cart.shippingEstimateInsideDhaka ?? 80;
  footer.innerHTML = `
    <div class="summary-line">
      <span>Subtotal</span>
      <strong>${formatBdt(state.cart.subtotalBdt)}</strong>
    </div>
    <div class="summary-line" style="color:var(--ink-muted); font-size:0.84rem;">
      <span>Est. BD Courier (Dhaka / Outside)</span>
      <span>${dhakaShip === 0 ? 'Free (৳15,000+)' : '৳ 80 / ৳ 150'}</span>
    </div>
    <div class="summary-line summary-total">
      <span>Delivery Zone</span>
      <span>Bangladesh (BD) Only</span>
    </div>
    ${
      isBd
        ? `<button type="button" class="btn-primary" style="width:100%; margin-top:10px;" id="proceedCheckoutBtn">
             Proceed to Bangladesh Checkout
           </button>`
        : `<button type="button" class="btn-secondary" style="width:100%; margin-top:10px;" id="cartSwitchBdBtn">
             Switch to Bangladesh (BD) to Purchase
           </button>`
    }
  `;

  document.getElementById('proceedCheckoutBtn')?.addEventListener('click', () => {
    const cartBackdrop = document.getElementById('cartBackdrop');
    cartBackdrop.classList.add('hidden');
    cartBackdrop.setAttribute('aria-hidden', 'true');
    openCheckoutModal();
  });

  document.getElementById('cartSwitchBdBtn')?.addEventListener('click', async () => {
    await switchRegion('BD');
    await loadCartAndRender();
  });
}

async function openCheckoutModal() {
  if (!state.session?.canPurchase) {
    openModal('bdGateModalBackdrop');
    return;
  }

  let addresses = [];
  try {
    const res = await apiFetch('/api/addresses');
    addresses = res.addresses || [];
  } catch {
    addresses = [];
  }

  const defaultAddr = addresses[0] || null;
  const BD_DISTRICTS_BY_DIVISION = {
    Dhaka: ['Dhaka', 'Faridpur', 'Gazipur', 'Gopalganj', 'Kishoreganj', 'Madaripur', 'Manikganj', 'Munshiganj', 'Narayanganj', 'Narsingdi', 'Rajbari', 'Shariatpur', 'Tangail'],
    Chattogram: ['Chattogram', 'Bandarban', 'Brahmanbaria', 'Chandpur', "Cox's Bazar", 'Cumilla', 'Feni', 'Khagrachari', 'Lakshmipur', 'Noakhali', 'Rangamati'],
    Rajshahi: ['Rajshahi', 'Bogura', 'Chapainawabganj', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Sirajganj'],
    Khulna: ['Khulna', 'Bagerhat', 'Chuadanga', 'Jashore', 'Jhenaidah', 'Kushtia', 'Magura', 'Meherpur', 'Narail', 'Satkhira'],
    Barishal: ['Barishal', 'Barguna', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur'],
    Sylhet: ['Sylhet', 'Habiganj', 'Moulvibazar', 'Sunamganj'],
    Rangpur: ['Rangpur', 'Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Thakurgaon'],
    Mymensingh: ['Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur']
  };
  const divisions = Object.keys(BD_DISTRICTS_BY_DIVISION);
  const BD_POSTAL_CODE_BY_DISTRICT = {
    Dhaka: '1000', Faridpur: '7800', Gazipur: '1700', Gopalganj: '8100', Kishoreganj: '2300',
    Madaripur: '7900', Manikganj: '1800', Munshiganj: '1500', Narayanganj: '1400', Narsingdi: '1600',
    Rajbari: '7700', Shariatpur: '8000', Tangail: '1900',
    Chattogram: '4000', Bandarban: '4600', Brahmanbaria: '3400', Chandpur: '3600', "Cox's Bazar": '4700',
    Cumilla: '3500', Feni: '3900', Khagrachari: '4400', Lakshmipur: '3700', Noakhali: '3800', Rangamati: '4500',
    Rajshahi: '6000', Bogura: '5800', Chapainawabganj: '6300', Joypurhat: '5900',
    Naogaon: '6500', Natore: '6400', Pabna: '6600', Sirajganj: '6700',
    Khulna: '9000', Bagerhat: '9300', Chuadanga: '7200', Jashore: '7400', Jhenaidah: '7300',
    Kushtia: '7000', Magura: '7600', Meherpur: '7100', Narail: '7500', Satkhira: '9400',
    Barishal: '8200', Barguna: '8700', Bhola: '8300', Jhalokati: '8400', Patuakhali: '8600', Pirojpur: '8500',
    Sylhet: '3100', Habiganj: '3300', Moulvibazar: '3200', Sunamganj: '3000',
    Rangpur: '5400', Dinajpur: '5200', Gaibandha: '5700', Kurigram: '5600',
    Lalmonirhat: '5500', Nilphamari: '5300', Panchagarh: '5000', Thakurgaon: '5100',
    Mymensingh: '2200', Jamalpur: '2000', Netrokona: '2400', Sherpur: '2100'
  };
  const initialDiv = defaultAddr?.DIVISION && BD_DISTRICTS_BY_DIVISION[defaultAddr.DIVISION] ? defaultAddr.DIVISION : 'Dhaka';
  const initialDistricts = BD_DISTRICTS_BY_DIVISION[initialDiv];
  const initialDist = defaultAddr?.DISTRICT && initialDistricts.includes(defaultAddr.DISTRICT) ? defaultAddr.DISTRICT : initialDistricts[0];
  const initialPostal = defaultAddr?.POSTAL_CODE || BD_POSTAL_CODE_BY_DISTRICT[initialDist] || '1000';

  document.getElementById('checkoutModalContent').innerHTML = `
    <div class="gate-badge">BANGLADESH (BD) EXCLUSIVE CHECKOUT · BDT (৳)</div>
    <h2 style="font-family:var(--font-serif); margin:4px 0 6px; font-size:1.9rem;">Complete Your Heritage Order</h2>
    <p style="margin:0 0 18px; color:var(--ink-muted); font-size:0.9rem;">
      Inserts verified records into <code>USER_ADDRESSES</code>, <code>ORDERS</code>, <code>ORDER_ITEMS</code>, and <code>PAYMENT_TRANSACTIONS</code> with <code>COUNTRY_CODE = 'BD'</code>.
    </p>

    <form id="checkoutForm">
      <div class="form-grid">
        <div class="form-field">
          <label>Recipient Full Name</label>
          <input name="recipientName" required value="${escapeHtml(defaultAddr?.RECIPIENT_NAME || state.session?.user?.FULL_NAME || '')}" placeholder="e.g. Farhana Rahman" />
        </div>
        <div class="form-field">
          <label>Bangladesh Mobile Number</label>
          <input name="phone" required value="${escapeHtml(defaultAddr?.PHONE || state.session?.user?.PHONE || '')}" placeholder="017XXXXXXXX" />
        </div>
        <div class="form-field">
          <label>Delivery Country (Locked)</label>
          <input value="Bangladesh (BD) — Only Permitted Country" disabled />
        </div>
        <div class="form-field">
          <label>Bangladesh Division</label>
          <select name="division" id="checkoutDivision" required>
            ${divisions
              .map(
                (div) =>
                  `<option value="${div}" ${initialDiv === div ? 'selected' : ''}>${div}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-field">
          <label id="checkoutDistrictLabel">District (${escapeHtml(initialDiv)} Division)</label>
          <select name="district" id="checkoutDistrict" required>
            ${initialDistricts
              .map(
                (dist) =>
                  `<option value="${escapeHtml(dist)}" ${initialDist === dist ? 'selected' : ''}>${escapeHtml(dist)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-field">
          <label>Postal Code (4 Digits)</label>
          <input name="postalCode" id="checkoutPostalCode" required pattern="\\d{4}" maxlength="4" value="${escapeHtml(initialPostal)}" placeholder="1000" />
        </div>
        <div class="form-field full">
          <label>Street Address / House / Road</label>
          <input name="streetAddress" required value="${escapeHtml(defaultAddr?.STREET_ADDRESS || '')}" placeholder="House, Road, Block / Area" />
        </div>
      </div>

      <div style="margin:8px 0 8px; font-size:0.86rem; font-weight:700;">Select Bangladesh Payment Method</div>
      <div class="payment-options" id="paymentOptions">
        <div class="pay-option ${state.selectedPayment === 'BKASH' ? 'selected' : ''}" data-pay="BKASH">bKash</div>
        <div class="pay-option ${state.selectedPayment === 'NAGAD' ? 'selected' : ''}" data-pay="NAGAD">Nagad</div>
        <div class="pay-option ${state.selectedPayment === 'ROCKET' ? 'selected' : ''}" data-pay="ROCKET">Rocket</div>
        <div class="pay-option ${state.selectedPayment === 'BD_CARD' ? 'selected' : ''}" data-pay="BD_CARD">BD Card (SSL)</div>
        <div class="pay-option ${state.selectedPayment === 'COD' ? 'selected' : ''}" data-pay="COD">Cash on Delivery</div>
      </div>

      <div class="form-field" id="walletPhoneField">
        <label>bKash / Nagad / Rocket Wallet Number</label>
        <input name="payerPhone" value="${escapeHtml(defaultAddr?.PHONE || state.session?.user?.PHONE || '01711223344')}" placeholder="017XXXXXXXX" />
      </div>

      <div class="form-field">
        <label>Gift Note / Craft Care Request (Optional)</label>
        <textarea name="notes" rows="2" placeholder="Include artisan provenance card…"></textarea>
      </div>

      <div style="background:var(--bg); padding:14px; border-radius:12px; border:1px solid var(--border); margin-bottom:16px;" id="checkoutSummaryBox"></div>

      <button type="submit" class="btn-primary" style="width:100%;">
        Confirm Order &amp; Pay in BDT
      </button>
    </form>
  `;

  function updateSummary() {
    const div = document.getElementById('checkoutDivision').value;
    const sub = state.cart.subtotalBdt;
    const ship = sub >= 15000 ? 0 : div === 'Dhaka' ? 80 : 150;
    document.getElementById('checkoutSummaryBox').innerHTML = `
      <div class="summary-line"><span>Items Subtotal (${state.cart.itemCount})</span><strong>${formatBdt(sub)}</strong></div>
      <div class="summary-line"><span>Bangladesh Courier (${escapeHtml(div)})</span><strong>${ship === 0 ? 'Free' : formatBdt(ship)}</strong></div>
      <div class="summary-line summary-total"><span>Total Payable (BDT)</span><strong>${formatBdt(sub + ship)}</strong></div>
    `;
  }
  function syncDistrictOptions() {
    const div = document.getElementById('checkoutDivision').value;
    const distSelect = document.getElementById('checkoutDistrict');
    const distLabel = document.getElementById('checkoutDistrictLabel');
    const postalInput = document.getElementById('checkoutPostalCode');
    const list = BD_DISTRICTS_BY_DIVISION[div] || [];
    const current = distSelect.value;
    distLabel.textContent = `District (${div} Division)`;
    distSelect.innerHTML = list
      .map((d) => `<option value="${escapeHtml(d)}" ${d === current ? 'selected' : ''}>${escapeHtml(d)}</option>`)
      .join('');
    if (!list.includes(current) && list.length > 0) {
      distSelect.value = list[0];
    }
    if (postalInput && BD_POSTAL_CODE_BY_DISTRICT[distSelect.value]) {
      postalInput.value = BD_POSTAL_CODE_BY_DISTRICT[distSelect.value];
    }
  }

  updateSummary();
  document.getElementById('checkoutDivision').addEventListener('change', () => {
    syncDistrictOptions();
    updateSummary();
  });
  document.getElementById('checkoutDistrict').addEventListener('change', (e) => {
    const postalInput = document.getElementById('checkoutPostalCode');
    const code = BD_POSTAL_CODE_BY_DISTRICT[e.target.value];
    if (postalInput && code) {
      postalInput.value = code;
    }
  });

  const walletField = document.getElementById('walletPhoneField');
  const toggleWallet = () => {
    walletField.style.display = ['BKASH', 'NAGAD', 'ROCKET'].includes(state.selectedPayment) ? 'flex' : 'none';
  };
  toggleWallet();

  document.querySelectorAll('#paymentOptions .pay-option').forEach((opt) => {
    opt.addEventListener('click', () => {
      state.selectedPayment = opt.dataset.pay;
      document.querySelectorAll('#paymentOptions .pay-option').forEach((el) => el.classList.remove('selected'));
      opt.classList.add('selected');
      toggleWallet();
    });
  });

  document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const payload = {
        deliveryCountryCode: 'BD',
        paymentMethod: state.selectedPayment,
        payerPhone: fd.get('payerPhone'),
        notes: fd.get('notes'),
        address: {
          countryCode: 'BD',
          recipientName: fd.get('recipientName'),
          phone: fd.get('phone'),
          division: fd.get('division'),
          district: fd.get('district'),
          postalCode: fd.get('postalCode'),
          streetAddress: fd.get('streetAddress')
        }
      };

      const result = await apiFetch('/api/checkout', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      await loadCartAndRender();
      await loadProducts();

      document.getElementById('checkoutModalContent').innerHTML = `
        <div class="receipt-box">
          <div class="gate-badge" style="background:rgba(27,101,74,0.12); color:var(--emerald);">ORDER CONFIRMED · BANGLADESH DELIVERY</div>
          <h2 style="font-family:var(--font-serif); margin:6px 0 8px;">Dhonnobad! Order ${escapeHtml(result.order.ORDER_NUMBER)}</h2>
          <p style="margin:0 0 14px;">
            Your handcrafted heritage pieces have been reserved in our Dhaka atelier.
          </p>
          <div class="detail-meta-list" style="background:#fff;">
            <div><strong>Order Number:</strong> ${escapeHtml(result.order.ORDER_NUMBER)}</div>
            <div><strong>Delivery Country:</strong> Bangladesh (${escapeHtml(result.order.DELIVERY_COUNTRY_CODE)})</div>
            <div><strong>Payment Gateway:</strong> ${escapeHtml(result.transaction.GATEWAY_PROVIDER)} (${escapeHtml(result.transaction.PAYMENT_METHOD)})</div>
            <div><strong>Gateway Reference:</strong> <code>${escapeHtml(result.transaction.GATEWAY_REF)}</code></div>
            <div><strong>Payment Status:</strong> ${escapeHtml(result.transaction.PAYMENT_STATUS)}</div>
            <div><strong>Total Amount:</strong> ${formatBdt(result.order.TOTAL_BDT)}</div>
          </div>
          <button type="button" class="btn-primary" id="doneReceiptBtn">Return to Archive</button>
        </div>
      `;
      document.getElementById('doneReceiptBtn').addEventListener('click', () => closeModal('checkoutModalBackdrop'));
      showToast(`Order ${result.order.ORDER_NUMBER} confirmed!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  openModal('checkoutModalBackdrop');
}

function openAuthModal() {
  const user = state.session?.user;
  if (user) {
    document.getElementById('authModalContent').innerHTML = `
      <div class="gate-badge">APP_USERS ACCOUNT</div>
      <h3 style="font-family:var(--font-serif); font-size:1.75rem; margin:4px 0 10px;">${escapeHtml(user.FULL_NAME)}</h3>
      <div class="detail-meta-list">
        <div><strong>Email:</strong> ${escapeHtml(user.EMAIL)} ${user.EMAIL_VERIFIED ? '<span class="verified-inline">✓ OTP Verified</span>' : ''}</div>
        <div><strong>Phone No.:</strong> ${escapeHtml(user.PHONE || 'Not set')} ${user.PHONE_VERIFIED ? '<span class="verified-inline">✓ OTP Verified</span>' : ''}</div>
        <div><strong>Country:</strong> ${escapeHtml(user.COUNTRY_CODE)}</div>
        <div><strong>Role:</strong> ${escapeHtml(user.ROLE)}</div>
      </div>
      <button type="button" class="btn-outline" id="logoutBtn">Sign Out</button>
    `;
    document.getElementById('logoutBtn').addEventListener('click', async () => {
      state.session = await apiFetch('/api/auth/logout', { method: 'POST' });
      resetOtpGateUi();
      renderSessionUi();
      closeModal('authModalBackdrop');
      showToast('Signed out. Please verify Email & Phone OTP to enter again.');
    });
    openModal('authModalBackdrop');
    return;
  }

  document.getElementById('authModalContent').innerHTML = `
    <div class="gate-badge">APP_USERS · ACCOUNT ACCESS</div>
    <h3 style="font-family:var(--font-serif); font-size:1.75rem; margin:4px 0 8px;">Sign In or Register</h3>
    <p style="font-size:0.86rem; color:var(--ink-muted); margin:0 0 14px;">
      Demo BD customer: <code>farhana@dhakaheritage.bd</code> / <code>heritage123</code>
    </p>
    <form id="loginForm">
      <div class="form-field">
        <label>Email</label>
        <input type="email" name="email" value="farhana@dhakaheritage.bd" required />
      </div>
      <div class="form-field">
        <label>Password</label>
        <input type="password" name="password" value="heritage123" required />
      </div>
      <button type="submit" class="btn-primary" style="width:100%;">Sign In</button>
    </form>
    <hr style="border:none; border-top:1px solid var(--border); margin:18px 0;" />
    <form id="registerForm">
      <div style="font-weight:700; font-size:0.86rem; margin-bottom:10px;">Create New Customer Account</div>
      <div class="form-field">
        <label>Full Name</label>
        <input name="fullName" required placeholder="e.g. Tariqul Islam" />
      </div>
      <div class="form-field">
        <label>Email</label>
        <input type="email" name="email" required placeholder="name@example.com" />
      </div>
      <div class="form-field">
        <label>BD Mobile (Optional)</label>
        <input name="phone" placeholder="017XXXXXXXX" />
      </div>
      <div class="form-field">
        <label>Password (min 6 chars)</label>
        <input type="password" name="password" minlength="6" required />
      </div>
      <button type="submit" class="btn-secondary" style="width:100%;">Create Account</button>
    </form>
  `;

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      state.session = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
      });
      await loadCartAndRender();
      closeModal('authModalBackdrop');
      showToast(`Welcome back, ${state.session.user.FULL_NAME}!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      state.session = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fd.get('fullName'),
          email: fd.get('email'),
          phone: fd.get('phone'),
          password: fd.get('password')
        })
      });
      await loadCartAndRender();
      closeModal('authModalBackdrop');
      showToast(`Account created for ${state.session.user.FULL_NAME}!`);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  openModal('authModalBackdrop');
}

async function openOrdersModal() {
  try {
    const { orders } = await apiFetch('/api/orders');
    const content = document.getElementById('ordersModalContent');
    if (orders.length === 0) {
      content.innerHTML = `
        <h2 style="font-family:var(--font-serif); margin:0 0 8px;">Your Heritage Orders</h2>
        <p style="color:var(--ink-muted);">No orders placed in this session yet. Add heritage items in Bangladesh (BD) mode to place an order.</p>
      `;
    } else {
      content.innerHTML = `
        <h2 style="font-family:var(--font-serif); margin:0 0 14px;">Your Heritage Orders (${orders.length})</h2>
        ${orders
          .map(
            (o) => `
            <div class="order-card">
              <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <strong>${escapeHtml(o.ORDER_NUMBER)}</strong>
                <span>${escapeHtml(o.ORDER_STATUS)} · ${escapeHtml(o.PAYMENT_METHOD || '')} (${escapeHtml(o.PAYMENT_STATUS || '')})</span>
              </div>
              <div style="font-size:0.84rem; color:var(--ink-muted); margin-bottom:8px;">
                Ship to: ${escapeHtml(o.shippingAddress?.RECIPIENT_NAME)}, ${escapeHtml(o.shippingAddress?.STREET_ADDRESS)}, ${escapeHtml(o.shippingAddress?.DISTRICT)}, ${escapeHtml(o.shippingAddress?.DIVISION)}, Bangladesh (BD)
              </div>
              <div style="font-size:0.86rem;">
                ${o.items.map((it) => `${escapeHtml(it.PRODUCT_NAME)} × ${it.QUANTITY} — ${formatBdt(it.LINE_TOTAL_BDT)}`).join('<br/>')}
              </div>
              <div style="margin-top:8px; font-weight:700;">Total: ${formatBdt(o.TOTAL_BDT)} · Ref: <code>${escapeHtml(o.GATEWAY_REF || 'N/A')}</code></div>
            </div>
          `
          )
          .join('')}
      `;
    }
    openModal('ordersModalBackdrop');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function openSchemaModal() {
  try {
    const { tables } = await apiFetch('/api/schema-overview');
    document.getElementById('schemaModalContent').innerHTML = `
      <div class="gate-badge">LIVE DATABASE ARCHITECTURE · ${tables.length} CORE TABLES &amp; ERD</div>
      <h2 style="font-family:var(--font-serif); margin:4px 0 6px;">Heritage E-Commerce Schema &amp; ERD Inspector</h2>
      <p style="margin:0 0 12px; color:var(--ink-muted); font-size:0.88rem;">
        Live foreign-key relationships in SQLite (<code>db/schema.sql</code>) with Email + Phone OTP verification and Bangladesh-only constraints on cart, shipping addresses, orders, and payments.
      </p>
      <pre class="erd-diagram">[APP_USERS] ──┬──&lt; [USER_SESSIONS] ──&lt; [OTP_VERIFICATIONS] (Email + Phone OTP)
              ├──&lt; [USER_ADDRESSES] (COUNTRY_CODE = 'BD')
              ├──&lt; [SHOPPING_CARTS] ──&lt; [CART_ITEMS] &gt;── [PRODUCTS] &lt;── [PRODUCT_CATEGORIES]
              └──&lt; [ORDERS] ──────────&lt; [ORDER_ITEMS] &gt;─ [PRODUCTS]
                      │
                      └──&lt; [PAYMENT_TRANSACTIONS] (BDT Gateways)</pre>
      <div class="schema-grid">
        ${tables
          .map((t) => {
            const fkHtml = (t.foreignKeys || []).length
              ? `<div class="schema-fks">${t.foreignKeys
                  .map((fk) => `<span>🔗 ${escapeHtml(fk.from)} → ${escapeHtml(fk.table)}(${escapeHtml(fk.to)})</span>`)
                  .join('')}</div>`
              : '';
            return `
              <div class="schema-card">
                <div class="schema-card-head">
                  <strong>${escapeHtml(t.tableName)}</strong>
                  <span class="row-pill">${t.rowCount} rows</span>
                </div>
                <div class="schema-cols">
                  ${t.columns.map((c) => `${c.pk ? '🔑 ' : ''}${escapeHtml(c.name)}`).join(' · ')}
                </div>
                ${fkHtml}
              </div>
            `;
          })
          .join('')}
      </div>
    `;
    openModal('schemaModalBackdrop');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function switchRegion(countryCode) {
  try {
    state.session = await apiFetch('/api/session/region', {
      method: 'POST',
      body: JSON.stringify({ countryCode })
    });
    renderSessionUi();
    renderProducts();
    showToast(
      state.session.canPurchase
        ? 'Region set to Bangladesh (BD) — Add to Cart & Checkout unlocked.'
        : `Region set to ${state.session.countryName} (${state.session.countryCode}) — Worldwide Browse Mode (Purchase locked to BD).`
    );
  } catch (err) {
    showToast(err.message, true);
  }
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (state.searchQuery) {
    params.set('q', state.searchQuery);
  }
  const qs = params.toString();
  const { products } = await apiFetch(`/api/products${qs ? `?${qs}` : ''}`);
  state.products = products;
  renderProducts();
}

function formatOtpCountdown(secs) {
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function updateOtpVerifyUi() {
  const badge = document.getElementById('otpStepBadge');
  const title = document.getElementById('otpStepTitle');
  const sub = document.getElementById('otpStepSub');
  const reqForm = document.getElementById('otpRequestForm');
  const verForm = document.getElementById('otpVerifyForm');
  const emailPill = document.getElementById('emailChannelPill');
  const phonePill = document.getElementById('phoneChannelPill');
  const emailInput = document.getElementById('emailOtpInput');
  const phoneInput = document.getElementById('phoneOtpInput');
  const devBox = document.getElementById('otpDevPreviewBox');
  const devText = document.getElementById('otpDevPreviewText');

  if (!state.otpChallenge) {
    badge.textContent = 'STEP 1 OF 2 · EMAIL & PHONE DETAILS';
    title.textContent = 'Start with Verified Contact';
    const isBd = (state.session?.countryCode || 'BD') === 'BD';
    sub.textContent = isBd
      ? 'Enter your name, email, and Bangladesh mobile number (e.g. 017XXXXXXXX) to receive verification OTPs.'
      : 'Enter your name, email, and phone number to receive verification OTPs for worldwide showcase access.';
    reqForm.classList.remove('hidden');
    verForm.classList.add('hidden');
    return;
  }

  badge.textContent = 'STEP 2 OF 2 · VERIFY BOTH OTPS';
  title.textContent = 'Enter Email & Phone OTPs';
  sub.textContent = `We dispatched 6-digit OTP codes to ${state.otpChallenge.maskedEmail} and ${state.otpChallenge.maskedPhone}.`;
  reqForm.classList.add('hidden');
  verForm.classList.remove('hidden');

  const emailVerified = Boolean(state.otpChannelStatus?.emailVerified);
  const phoneVerified = Boolean(state.otpChannelStatus?.phoneVerified);
  emailPill.textContent = `Email: ${emailVerified ? '✓ Verified' : 'Pending OTP'}`;
  emailPill.classList.toggle('verified', emailVerified);
  phonePill.textContent = `Phone: ${phoneVerified ? '✓ Verified' : 'Pending OTP'}`;
  phonePill.classList.toggle('verified', phoneVerified);

  emailInput.disabled = emailVerified;
  emailInput.required = !emailVerified;
  phoneInput.disabled = phoneVerified;
  phoneInput.required = !phoneVerified;

  if (state.otpChallenge.devOtpPreview) {
    devBox.classList.remove('hidden');
    devText.innerHTML = `<strong>Local Dev OTP Dispatch:</strong> Email OTP <code>${escapeHtml(state.otpChallenge.devOtpPreview.emailOtp)}</code> · Phone OTP <code>${escapeHtml(state.otpChallenge.devOtpPreview.phoneOtp)}</code>`;
  } else {
    devBox.classList.add('hidden');
  }
}

function resetOtpGateUi() {
  if (state.otpTimerHandle) {
    clearInterval(state.otpTimerHandle);
    state.otpTimerHandle = null;
  }
  state.otpChallenge = null;
  state.otpChannelStatus = { emailVerified: false, phoneVerified: false };
  state.otpSecondsLeft = 0;
  document.getElementById('emailOtpInput').value = '';
  document.getElementById('phoneOtpInput').value = '';
  updateOtpVerifyUi();
}

async function requestEmailAndPhoneOtp() {
  const fullName = document.getElementById('otpFullName').value.trim();
  const email = document.getElementById('otpEmail').value.trim();
  const phone = document.getElementById('otpPhone').value.trim();
  const sendBtn = document.getElementById('sendOtpBtn');
  sendBtn.disabled = true;
  try {
    const res = await apiFetch('/api/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({
        fullName,
        email,
        phone,
        countryCode: state.session?.countryCode || 'BD'
      })
    });
    state.otpChallenge = res;
    state.otpChannelStatus = res.channelStatus || { emailVerified: false, phoneVerified: false };
    state.otpSecondsLeft = res.expiresInSeconds || 600;
    document.getElementById('emailOtpInput').value = '';
    document.getElementById('phoneOtpInput').value = '';
    document.getElementById('otpTimerPill').textContent = `Expires in ${formatOtpCountdown(state.otpSecondsLeft)}`;

    if (state.otpTimerHandle) clearInterval(state.otpTimerHandle);
    state.otpTimerHandle = setInterval(() => {
      if (state.otpSecondsLeft > 0) {
        state.otpSecondsLeft -= 1;
        document.getElementById('otpTimerPill').textContent = `Expires in ${formatOtpCountdown(state.otpSecondsLeft)}`;
      }
    }, 1000);

    updateOtpVerifyUi();
    showToast(res.message || 'Verification OTPs sent.');
  } catch (err) {
    showToast(err.message, true);
  } finally {
    sendBtn.disabled = false;
  }
}

function bindEvents() {
  document.getElementById('otpRegionSelect').addEventListener('change', (e) => {
    switchRegion(e.target.value);
  });

  document.getElementById('fillDemoOtpBtn').addEventListener('click', () => {
    document.getElementById('otpFullName').value = 'Farhana Rahman';
    document.getElementById('otpEmail').value = 'farhana@dhakaheritage.bd';
    document.getElementById('otpPhone').value = '01711223344';
  });

  document.getElementById('otpRequestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await requestEmailAndPhoneOtp();
  });

  document.getElementById('resendOtpBtn').addEventListener('click', async () => {
    await requestEmailAndPhoneOtp();
  });

  document.getElementById('changeContactBtn').addEventListener('click', () => {
    resetOtpGateUi();
  });

  document.getElementById('autoFillDevOtpsBtn').addEventListener('click', () => {
    if (state.otpChallenge?.devOtpPreview) {
      document.getElementById('emailOtpInput').value = state.otpChallenge.devOtpPreview.emailOtp;
      document.getElementById('phoneOtpInput').value = state.otpChallenge.devOtpPreview.phoneOtp;
    }
  });

  document.getElementById('emailOtpInput').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  });
  document.getElementById('phoneOtpInput').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  });

  document.getElementById('otpVerifyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.otpChallenge) return;
    const verifyBtn = document.getElementById('verifyOtpBtn');
    verifyBtn.disabled = true;
    try {
      const res = await apiFetch('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          challengeId: state.otpChallenge.challengeId,
          emailOtp: state.otpChannelStatus.emailVerified ? '' : document.getElementById('emailOtpInput').value.trim(),
          phoneOtp: state.otpChannelStatus.phoneVerified ? '' : document.getElementById('phoneOtpInput').value.trim()
        })
      });
      if (res.channelStatus) {
        state.otpChannelStatus = res.channelStatus;
        updateOtpVerifyUi();
      }
      if (res.verificationComplete) {
        state.session = res;
        resetOtpGateUi();
        renderSessionUi();
        await Promise.all([loadProducts(), loadCartAndRender()]);
        showToast("Email & Phone verified! Welcome to SHAMMII'S ARCHIVE.");
      } else {
        showToast(res.message || 'Please complete verification for both channels.');
      }
    } catch (err) {
      if (err.data?.channelStatus) {
        state.otpChannelStatus = err.data.channelStatus;
        updateOtpVerifyUi();
      }
      showToast(err.message, true);
    } finally {
      verifyBtn.disabled = false;
    }
  });

  document.getElementById('regionSelect').addEventListener('change', (e) => {
    switchRegion(e.target.value);
  });

  document.getElementById('testInternationalBtn').addEventListener('click', () => {
    switchRegion(state.session?.countryCode === 'BD' ? 'US' : 'BD');
  });

  document.getElementById('switchBackToBdBtn').addEventListener('click', () => switchRegion('BD'));
  document.getElementById('gateSwitchToBdBtn').addEventListener('click', async () => {
    await switchRegion('BD');
    closeModal('bdGateModalBackdrop');
  });
  document.getElementById('gateContinueBrowseBtn').addEventListener('click', () => closeModal('bdGateModalBackdrop'));

  let searchTimer = null;
  document.getElementById('searchInput').addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.searchQuery = e.target.value.trim();
      loadProducts();
    }, 200);
  });

  document.getElementById('openCartBtn').addEventListener('click', async () => {
    await loadCartAndRender();
    const cartBackdrop = document.getElementById('cartBackdrop');
    cartBackdrop.classList.remove('hidden');
    cartBackdrop.setAttribute('aria-hidden', 'false');
  });
  document.getElementById('closeCartBtn').addEventListener('click', () => {
    const cartBackdrop = document.getElementById('cartBackdrop');
    cartBackdrop.classList.add('hidden');
    cartBackdrop.setAttribute('aria-hidden', 'true');
  });
  document.getElementById('cartBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'cartBackdrop') {
      e.target.classList.add('hidden');
      e.target.setAttribute('aria-hidden', 'true');
    }
  });

  document.getElementById('authBtn').addEventListener('click', openAuthModal);
  document.getElementById('openOrdersBtn').addEventListener('click', openOrdersModal);
  document.getElementById('openSchemaBtn')?.addEventListener('click', openSchemaModal);
  document.getElementById('footerSchemaBtn')?.addEventListener('click', openSchemaModal);

  const modalClosers = [
    ['closeProductModalBtn', 'productModalBackdrop'],
    ['closeBdGateBtn', 'bdGateModalBackdrop'],
    ['closeCheckoutBtn', 'checkoutModalBackdrop'],
    ['closeAuthBtn', 'authModalBackdrop'],
    ['closeOrdersBtn', 'ordersModalBackdrop'],
    ['closeSchemaBtn', 'schemaModalBackdrop']
  ];
  for (const [btnId, backdropId] of modalClosers) {
    document.getElementById(btnId).addEventListener('click', () => closeModal(backdropId));
    document.getElementById(backdropId).addEventListener('click', (e) => {
      if (e.target.id === backdropId) closeModal(backdropId);
    });
  }
}

async function init() {
  bindEvents();
  try {
    const [session, catRes] = await Promise.all([apiFetch('/api/session'), apiFetch('/api/categories')]);
    state.session = session;
    state.categories = catRes.categories || [];
    renderSessionUi();
    renderCategories();
    await Promise.all([loadProducts(), loadCartAndRender()]);
  } catch (err) {
    showToast(`Failed to load storefront: ${err.message}`, true);
  }
}

init();
