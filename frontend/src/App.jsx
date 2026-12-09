import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch, resolveImageUrl } from './api/client';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import CollectionBlock from './components/CollectionBlock';
import OtpStartGate from './components/OtpStartGate';
import AdminPage from './components/AdminPage';
import {
  AuthModal,
  BdGateModal,
  OrdersModal,
  ProductDetailModal,
  SchemaModal
} from './components/Modals';

const HERBS_CATEGORY_SLUGS = new Set(['agro-herbs-botanicals', 'agro-botanical-powders']);

function isHerbsCategory(slug) {
  const normalized = String(slug || '').toLowerCase();
  return HERBS_CATEGORY_SLUGS.has(normalized) || normalized.startsWith('agro-');
}

const REGIONS = [
  { code: 'BD', label: 'Bangladesh (BD) — Full Access' },
  { code: 'US', label: 'United States (US) — View Only' },
  { code: 'GB', label: 'United Kingdom (GB) — View Only' },
  { code: 'DE', label: 'Germany / EU (DE) — View Only' },
  { code: 'AE', label: 'UAE (AE) — View Only' },
  { code: 'JP', label: 'Japan (JP) — View Only' },
  { code: 'CA', label: 'Canada (CA) — View Only' },
  { code: 'AU', label: 'Australia (AU) — View Only' }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({ items: [], itemCount: 0, subtotalBdt: 0, canPurchase: true });
  const [activeCraftCategory, setActiveCraftCategory] = useState('all');
  const [activeHerbsCategory, setActiveHerbsCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [bdGateOpen, setBdGateOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [schemaOpen, setSchemaOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [orders, setOrders] = useState([]);
  const [schemaData, setSchemaData] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [adminViewOpen, setAdminViewOpen] = useState(false);

  const showToast = useCallback((message, isError = false) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, isError }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshCart = useCallback(async () => {
    const data = await apiFetch('/api/cart');
    setCart(data);
    setSession((prev) =>
      prev ? { ...prev, cartSummary: { itemCount: data.itemCount, subtotalBdt: data.subtotalBdt } } : prev
    );
  }, []);

  const loadProducts = useCallback(async (query) => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    const qs = params.toString();
    const { products: list } = await apiFetch(`/api/products${qs ? `?${qs}` : ''}`);
    setProducts(list || []);
  }, []);

  useEffect(() => {
    Promise.all([apiFetch('/api/session'), apiFetch('/api/categories')])
      .then(([s, catRes]) => {
        setSession(s);
        setCategories(catRes.categories || []);
        return Promise.all([loadProducts(''), refreshCart()]);
      })
      .catch((err) => showToast(`Failed to connect to API: ${err.message}`, true));
  }, [loadProducts, refreshCart, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts(searchQuery).catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, loadProducts]);

  const craftCategories = useMemo(
    () => categories.filter((c) => !isHerbsCategory(c.SLUG)),
    [categories]
  );

  const herbsCategories = useMemo(
    () => categories.filter((c) => isHerbsCategory(c.SLUG)),
    [categories]
  );

  const craftProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !isHerbsCategory(p.CATEGORY_SLUG) &&
          (activeCraftCategory === 'all' || p.CATEGORY_SLUG === activeCraftCategory)
      ),
    [products, activeCraftCategory]
  );

  const herbsProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          isHerbsCategory(p.CATEGORY_SLUG) &&
          (activeHerbsCategory === 'all' || p.CATEGORY_SLUG === activeHerbsCategory)
      ),
    [products, activeHerbsCategory]
  );

  const isBd = Boolean(session?.canPurchase);
  const viewCurrency = session?.viewCurrency || 'BDT';

  async function switchRegion(countryCode) {
    try {
      const updated = await apiFetch('/api/session/region', {
        method: 'POST',
        body: JSON.stringify({ countryCode })
      });
      setSession(updated);
      await refreshCart();
      showToast(
        updated.canPurchase
          ? 'Region set to Bangladesh (BD) — Add to Cart & Checkout unlocked.'
          : `Region set to ${updated.countryName} (${updated.countryCode}) — Worldwide Browse Mode (Purchase locked to BD).`
      );
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleAddToCart(productId) {
    if (!isBd) {
      setBdGateOpen(true);
      return;
    }
    try {
      const res = await apiFetch('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: 1, countryCode: session.countryCode })
      });
      setCart(res.cart);
      setSession((prev) =>
        prev ? { ...prev, cartSummary: { itemCount: res.cart.itemCount, subtotalBdt: res.cart.subtotalBdt } } : prev
      );
      showToast(res.message || 'Added to Bangladesh cart.');
    } catch (err) {
      if (err.data?.code === 'BD_ONLY_RESTRICTION') {
        setBdGateOpen(true);
      } else {
        showToast(err.message, true);
      }
    }
  }

  async function handleInspectProduct(slug) {
    try {
      const { product } = await apiFetch(`/api/products/${encodeURIComponent(slug)}`);
      setSelectedProduct(product);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleOpenOrders() {
    try {
      const res = await apiFetch('/api/orders');
      setOrders(res.orders || []);
      setOrdersOpen(true);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  async function handleOpenSchema() {
    try {
      const data = await apiFetch('/api/schema-overview');
      setSchemaData(data);
      setSchemaOpen(true);
    } catch (err) {
      showToast(err.message, true);
    }
  }

  if (!session) {
    return (
      <div className="otp-gate-page">
        <div className="loading-state">Connecting to SHAMMII&apos;S ARCHIVE…</div>
      </div>
    );
  }

  if (!session.otpVerified) {
    return (
      <>
        <OtpStartGate
          session={session}
          regions={REGIONS}
          onRegionChange={switchRegion}
          onToast={showToast}
          onVerified={async (updatedSession) => {
            setSession(updatedSession);
            await Promise.all([loadProducts(searchQuery), refreshCart()]);
          }}
        />
        <div className="toast-container" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.isError ? 'error' : ''}`}>
              {t.message}
            </div>
          ))}
        </div>
      </>
    );
  }

  if (adminViewOpen) {
    return (
      <>
        <AdminPage
          categories={categories}
          onToast={showToast}
          onOpenCustomerPage={async () => {
            setAdminViewOpen(false);
            const catRes = await apiFetch('/api/categories');
            setCategories(catRes.categories || []);
            await Promise.all([loadProducts(searchQuery), refreshCart()]);
          }}
        />
        <div className="toast-container" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.isError ? 'error' : ''}`}>
              {t.message}
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="policy-bar">
        <div className="container policy-bar-inner">
          <div className="policy-left">
            <span className={`pulse-dot ${!isBd ? 'restricted' : ''}`} />
            <span>
              Worldwide Heritage Showcase · Open Globally · Cart &amp; Purchase Exclusive to Bangladesh (BD)
            </span>
          </div>
          <div className="policy-right">
            <label htmlFor="regionSelect" className="region-label">Visitor / Delivery Region:</label>
            <select
              id="regionSelect"
              className="region-select"
              value={session?.countryCode || 'BD'}
              onChange={(e) => switchRegion(e.target.value)}
            >
              {REGIONS.map((r) => (
                <option key={r.code} value={r.code}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand">
            <span className="brand-emblem" aria-hidden="true">❖</span>
            <div>
              <div className="brand-title">SHAMMII&apos;S ARCHIVE</div>
              <div className="brand-subtitle">Living Heritage of Bengal</div>
            </div>
          </a>

          <nav className="main-nav" aria-label="Primary">
            <a href="#craft-block">Heritage Crafts</a>
            <a href="#herbs-block">Herbs &amp; Botanicals</a>
            <a href="#origins">Artisan Clusters</a>
            <button type="button" className="nav-btn" onClick={handleOpenSchema}>DB Schema</button>
            <button type="button" className="nav-btn" onClick={handleOpenOrders}>Orders</button>
          </nav>

          <div className="header-actions">
            <button type="button" className="btn-outline" onClick={() => setAdminViewOpen(true)}>
              Admin Level
            </button>
            <button type="button" className="btn-outline" onClick={() => setAuthOpen(true)}>
              {session?.user
                ? `${session.emailVerified && session.phoneVerified ? '✓ ' : ''}${session.user.FULL_NAME.split(' ')[0]}`
                : 'Sign In'}
            </button>
            <button
              type="button"
              className="cart-btn"
              onClick={async () => {
                await refreshCart();
                setCartOpen(true);
              }}
            >
              <span>Cart</span>
              <span className="cart-badge">{session?.cartSummary?.itemCount ?? cart.itemCount ?? 0}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className={`hero-eyebrow ${!isBd ? 'worldwide-locked' : ''}`}>
                {!session
                  ? 'Connecting to Spring Boot & Oracle 12c…'
                  : isBd
                  ? '🇧🇩 Bangladesh (BD) Detected · Add to Cart & Checkout Active (BDT ৳)'
                  : `🌍 Worldwide Showcase (${session.countryName}) · Browse Free · Purchase BD Only`}
              </div>
              <h1>
                Timeless Crafts of Bengal,<br />
                <em>Admired Worldwide.</em>
              </h1>
              <p className="hero-lead">
                Explore centuries-old Dhakai Jamdani, Jamalpur Nakshi Kantha, Rajshahi Mulberry Silk,
                and Dhamrai Lost-Wax Brassware from anywhere across the globe. Powered by{' '}
                <strong>React JS</strong>, <strong>Spring Boot REST API</strong>, and <strong>Oracle 12c</strong>,
                with cart reservation and purchase exclusively enabled inside <strong>Bangladesh (BD)</strong>.
              </p>
              <div className="hero-actions">
                <a href="#collection" className="btn-primary">Explore the Archive</a>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => switchRegion(isBd ? 'US' : 'BD')}
                >
                  {isBd ? 'Preview Worldwide View (US)' : 'Switch Back to Bangladesh (BD)'}
                </button>
              </div>
              <div className="hero-metrics">
                <div>
                  <strong>{categories.length || 8}</strong>
                  <span>Craft &amp; Agro Categories</span>
                </div>
                <div>
                  <strong>Oracle 12c</strong>
                  <span>11-Table Schema</span>
                </div>
                <div>
                  <strong>BD Only</strong>
                  <span>Cart &amp; Checkout Policy</span>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-frame">
                <img
                  src={resolveImageUrl('/images/hero-heritage.jpg')}
                  alt="Dhakai Jamdani muslin, terracotta amphora, and Dhamrai brass lamp in golden-hour light"
                />
                <div className="hero-caption">
                  <span className="caption-tag">Sonargaon · Dhamrai · Jamalpur</span>
                  <p>Curated museum-grade pieces directly from Bangladeshi master guilds.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="policy-strip">
          <div className="container policy-strip-grid">
            <div className="policy-card">
              <span className="policy-icon">🌍</span>
              <div>
                <h3>Open Worldwide Viewing</h3>
                <p>Visitors from London, New York, Tokyo, or Dubai can browse every craft, artisan story, and BDT/USD reference price.</p>
              </div>
            </div>
            <div className="policy-card policy-card-highlight">
              <span className="policy-icon">🇧🇩</span>
              <div>
                <h3>Add to Cart &amp; Purchase: Bangladesh Only</h3>
                <p>Oracle 12c constraints &amp; Spring Boot guards enforce <code>COUNTRY_CODE = &apos;BD&apos;</code> on carts, addresses, orders, and payments.</p>
              </div>
            </div>
            <div className="policy-card">
              <span className="policy-icon">🪷</span>
              <div>
                <h3>Local BD Gateways</h3>
                <p>Checkout in BDT (৳) via bKash, Nagad, Rocket, SSLCommerz BD Cards, and Cash on Delivery across 8 divisions.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="collection-section" id="collection">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="section-kicker">Curated Heritage &amp; Botanical Archive</span>
                <h2>Craft &amp; Herbs Showcase</h2>
              </div>
              <div className="search-box">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Jamdani, Moringa, Henna, Turmeric, Beetroot…"
                  aria-label="Search heritage products"
                />
              </div>
            </div>

            <div className="block-jump-bar" aria-label="Jump to product block">
              <a href="#craft-block" className="block-jump-pill block-jump-pill--craft">
                <span>Heritage Crafts Block</span>
                <span className="jump-count">{craftProducts.length}</span>
              </a>
              <a href="#herbs-block" className="block-jump-pill block-jump-pill--herbs">
                <span>Herbs &amp; Botanicals Block</span>
                <span className="jump-count">{herbsProducts.length}</span>
              </a>
            </div>

            {!isBd && session && (
              <div className="region-notice-bar">
                <div>
                  <strong>Worldwide Museum View Active ({session.countryName} ({session.countryCode})):</strong> You can
                  freely inspect every piece, material specification, and artisan story.{' '}
                  <em>Add to Cart and Product Purchase are restricted to Bangladesh (BD).</em>
                </div>
                <button type="button" className="btn-small-light" onClick={() => switchRegion('BD')}>
                  Switch to Bangladesh (BD)
                </button>
              </div>
            )}

            <div className="collection-blocks-stack">
              <CollectionBlock
                id="craft-block"
                variant="craft"
                kicker="Block 01 · Artisan Guilds & Handloom"
                title="Heritage Craft Products"
                subtitle="Handloom Dhakai Jamdani, Nakshi Kantha, Rajshahi Mulberry Silk, Dhamrai Brassware, Terracotta & Shitalpati."
                allLabel="All Crafts"
                artisanPrefix="Crafted by"
                inspectLabel="Craft Story"
                emptyMessage="No heritage craft pieces matched your filter."
                categories={craftCategories}
                activeCategory={activeCraftCategory}
                onSelectCategory={setActiveCraftCategory}
                products={craftProducts}
                isBd={isBd}
                viewCurrency={viewCurrency}
                onInspect={handleInspectProduct}
                onAddToCart={handleAddToCart}
              />

              <CollectionBlock
                id="herbs-block"
                variant="herbs"
                kicker="Block 02 · Bangladesh Agro Collectives"
                title="Herbs & Botanical Products"
                subtitle="Sun-dried Moringa & Henna leaves, fresh Natore Aloe Vera, Khagrachari hill turmeric, and stone-milled botanical powders."
                allLabel="All Herbs & Botanicals"
                artisanPrefix="Harvested / Milled by"
                inspectLabel="Botanical Story"
                emptyMessage="No herbs or botanical products matched your filter."
                categories={herbsCategories}
                activeCategory={activeHerbsCategory}
                onSelectCategory={setActiveHerbsCategory}
                products={herbsProducts}
                isBd={isBd}
                viewCurrency={viewCurrency}
                onInspect={handleInspectProduct}
                onAddToCart={handleAddToCart}
              />
            </div>
          </div>
        </section>

        <section className="origins-section" id="origins">
          <div className="container">
            <div className="section-header">
              <div>
                <span className="section-kicker">Geographic Provenance</span>
                <h2>Heritage Craft &amp; Agro Clusters of Bangladesh</h2>
              </div>
            </div>
            <div className="origins-grid">
              {categories.map((cat) => (
                <article className="origin-card" key={cat.CATEGORY_ID}>
                  <div className="origin-region">{cat.ORIGIN_REGION}</div>
                  <h3>{cat.NAME}</h3>
                  <p>{cat.DESCRIPTION}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <div className="brand-title">SHAMMII&apos;S ARCHIVE</div>
            <p className="footer-note">
              React JS · Spring Boot REST API · Oracle 12c · Worldwide Showcase, BD-Only Cart &amp; Purchase.
            </p>
          </div>
          <div className="footer-links">
            <span>Currency: BDT (৳)</span>
            <span>·</span>
            <span>bKash · Nagad · Rocket · COD</span>
            <span>·</span>
            <button type="button" className="link-btn" onClick={handleOpenSchema}>Inspect 10 DB Tables</button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        cart={cart}
        isBd={isBd}
        onClose={() => setCartOpen(false)}
        onUpdateQty={async (id, qty) => {
          try {
            await apiFetch(`/api/cart/items/${id}`, {
              method: 'PATCH',
              body: JSON.stringify({ quantity: qty })
            });
            await refreshCart();
          } catch (err) {
            showToast(err.message, true);
          }
        }}
        onRemoveItem={async (id) => {
          try {
            await apiFetch(`/api/cart/items/${id}`, { method: 'DELETE' });
            await refreshCart();
          } catch (err) {
            showToast(err.message, true);
          }
        }}
        onSwitchToBd={() => switchRegion('BD')}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <ProductDetailModal
        product={selectedProduct}
        isBd={isBd}
        viewCurrency={viewCurrency}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <BdGateModal
        open={bdGateOpen}
        session={session}
        onClose={() => setBdGateOpen(false)}
        onSwitchToBd={async () => {
          await switchRegion('BD');
          setBdGateOpen(false);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        cart={cart}
        session={session}
        onClose={() => setCheckoutOpen(false)}
        onToast={showToast}
        onOrderComplete={async (orderNumber) => {
          showToast(`Order ${orderNumber} confirmed!`);
          await Promise.all([refreshCart(), loadProducts(searchQuery)]);
        }}
      />

      <AuthModal
        open={authOpen}
        user={session?.user}
        onClose={() => setAuthOpen(false)}
        onLogin={async (email, password) => {
          try {
            const s = await apiFetch('/api/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email, password })
            });
            setSession(s);
            await refreshCart();
            setAuthOpen(false);
            showToast(`Welcome back, ${s.user.FULL_NAME}!`);
          } catch (err) {
            showToast(err.message, true);
          }
        }}
        onRegister={async (reg) => {
          try {
            const s = await apiFetch('/api/auth/register', {
              method: 'POST',
              body: JSON.stringify(reg)
            });
            setSession(s);
            await refreshCart();
            setAuthOpen(false);
            showToast(`Account created for ${s.user.FULL_NAME}!`);
          } catch (err) {
            showToast(err.message, true);
          }
        }}
        onLogout={async () => {
          const s = await apiFetch('/api/auth/logout', { method: 'POST' });
          setSession(s);
          await refreshCart();
          setAuthOpen(false);
          showToast('Signed out.');
        }}
      />

      <OrdersModal open={ordersOpen} orders={orders} onClose={() => setOrdersOpen(false)} />
      <SchemaModal open={schemaOpen} schemaData={schemaData} onClose={() => setSchemaOpen(false)} />

      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.isError ? 'error' : ''}`}>
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}
