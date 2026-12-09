import React, { useState } from 'react';
import { formatBdt, formatReferencePrice, resolveImageUrl } from '../api/client';

export function ProductDetailModal({ product, isBd, viewCurrency, onClose, onAddToCart }) {
  if (!product) return null;
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Heritage Piece Details">
        <button type="button" className="icon-close modal-close" onClick={onClose}>&times;</button>
        <div className="detail-grid">
          <div>
            <img className="detail-img" src={resolveImageUrl(product.IMAGE_URL)} alt={product.NAME} />
          </div>
          <div>
            <div className="product-category">{product.CATEGORY_NAME} · {product.SKU}</div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '6px 0 10px', fontSize: '2rem', lineHeight: 1.15 }}>
              {product.NAME}
            </h2>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
              <strong className="price-bdt" style={{ fontSize: '1.4rem' }}>{formatBdt(product.PRICE_BDT)}</strong>
              <span className="price-ref">{formatReferencePrice(product.PRICE_BDT, viewCurrency)}</span>
            </div>
            <p style={{ margin: '0 0 12px', color: 'var(--ink-muted)' }}>{product.STORY}</p>
            <div className="detail-meta-list">
              <div><strong>Artisan / Guild:</strong> {product.ARTISAN_NAME}</div>
              <div><strong>Origin:</strong> {product.HERITAGE_ORIGIN}</div>
              <div><strong>Heritage Era:</strong> {product.CRAFT_ERA}</div>
              <div><strong>Material:</strong> {product.MATERIAL}</div>
              <div><strong>Dimensions:</strong> {product.DIMENSIONS}</div>
              <div><strong>Atelier Stock:</strong> {product.STOCK_QTY} authentic piece(s)</div>
              <div><strong>Fulfillment Policy:</strong> Worldwide Viewing · Add to Cart &amp; Purchase in Bangladesh (BD) Only</div>
            </div>
            <button type="button" className="btn-primary" onClick={() => onAddToCart(product.PRODUCT_ID)}>
              {isBd ? 'Add to Bangladesh Cart' : 'BD Purchase Only (See Policy)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BdGateModal({ open, session, onClose, onSwitchToBd }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-narrow" role="dialog" aria-modal="true" aria-label="Bangladesh-Only Purchase Notice">
        <button type="button" className="icon-close modal-close" onClick={onClose}>&times;</button>
        <div className="gate-modal-body">
          <div className="gate-badge">BD-ONLY PURCHASE POLICY</div>
          <h3>Available Exclusively in Bangladesh (BD)</h3>
          <p>
            Your session is currently browsing from{' '}
            <strong>{session?.countryName} ({session?.countryCode})</strong>. Worldwide visitors can admire every
            Bangladeshi heritage item freely, while <strong>Add to Cart and Product Purchases are exclusively available inside Bangladesh (BD)</strong>.
          </p>
          <div className="gate-rules">
            <div>✓ Worldwide browsing, search, and craft provenance open globally</div>
            <div>✓ Delivery addresses enforced to Bangladesh&apos;s 8 divisions</div>
            <div>✓ Checkout in BDT (৳) via bKash, Nagad, Rocket, BD Card, or COD</div>
          </div>
          <div className="gate-actions">
            <button type="button" className="btn-primary" onClick={onSwitchToBd}>
              Switch Region to Bangladesh (BD)
            </button>
            <button type="button" className="btn-outline" onClick={onClose}>
              Continue Worldwide Browsing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthModal({ open, user, onClose, onLogin, onRegister, onLogout }) {
  const [loginEmail, setLoginEmail] = useState('farhana@dhakaheritage.bd');
  const [loginPassword, setLoginPassword] = useState('heritage123');
  const [reg, setReg] = useState({ fullName: '', email: '', phone: '', password: '' });

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-narrow" role="dialog" aria-modal="true" aria-label="Account Sign In">
        <button type="button" className="icon-close modal-close" onClick={onClose}>&times;</button>
        {user ? (
          <>
            <div className="gate-badge">APP_USERS ACCOUNT</div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', margin: '4px 0 10px' }}>
              {user.FULL_NAME}
            </h3>
            <div className="detail-meta-list">
              <div>
                <strong>Email:</strong> {user.EMAIL}{' '}
                {user.EMAIL_VERIFIED ? <span className="verified-inline">✓ OTP Verified</span> : null}
              </div>
              <div>
                <strong>Phone No.:</strong> {user.PHONE || 'Not set'}{' '}
                {user.PHONE_VERIFIED ? <span className="verified-inline">✓ OTP Verified</span> : null}
              </div>
              <div><strong>Country:</strong> {user.COUNTRY_CODE}</div>
              <div><strong>Role:</strong> {user.ROLE}</div>
            </div>
            <button type="button" className="btn-outline" onClick={onLogout}>Sign Out</button>
          </>
        ) : (
          <>
            <div className="gate-badge">APP_USERS · ACCOUNT ACCESS</div>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', margin: '4px 0 8px' }}>
              Sign In or Register
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', margin: '0 0 14px' }}>
              Demo BD customer: <code>farhana@dhakaheritage.bd</code> / <code>heritage123</code>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onLogin(loginEmail, loginPassword);
              }}
            >
              <div className="form-field">
                <label>Email</label>
                <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required />
              </div>
              <div className="form-field">
                <label>Password</label>
                <input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>Sign In</button>
            </form>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '18px 0' }} />
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onRegister(reg);
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 10 }}>Create New Customer Account</div>
              <div className="form-field">
                <label>Full Name</label>
                <input value={reg.fullName} onChange={(e) => setReg({ ...reg, fullName: e.target.value })} required placeholder="e.g. Tariqul Islam" />
              </div>
              <div className="form-field">
                <label>Email</label>
                <input type="email" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} required placeholder="name@example.com" />
              </div>
              <div className="form-field">
                <label>BD Mobile (Optional)</label>
                <input value={reg.phone} onChange={(e) => setReg({ ...reg, phone: e.target.value })} placeholder="017XXXXXXXX" />
              </div>
              <div className="form-field">
                <label>Password (min 6 chars)</label>
                <input type="password" minLength={6} value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} required />
              </div>
              <button type="submit" className="btn-secondary" style={{ width: '100%' }}>Create Account</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export function OrdersModal({ open, orders, onClose }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Order History">
        <button type="button" className="icon-close modal-close" onClick={onClose}>&times;</button>
        <h2 style={{ fontFamily: 'var(--font-serif)', margin: '0 0 14px' }}>
          Your Heritage Orders ({orders.length})
        </h2>
        {orders.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)' }}>
            No orders placed in this session yet. Add heritage items in Bangladesh (BD) mode to place an order.
          </p>
        ) : (
          orders.map((o) => (
            <div className="order-card" key={o.ORDER_ID}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <strong>{o.ORDER_NUMBER}</strong>
                <span>{o.ORDER_STATUS} · {o.PAYMENT_METHOD || ''} ({o.PAYMENT_STATUS || ''})</span>
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: 8 }}>
                Ship to: {o.shippingAddress?.RECIPIENT_NAME}, {o.shippingAddress?.STREET_ADDRESS}, {o.shippingAddress?.DISTRICT},{' '}
                {o.shippingAddress?.DIVISION}, Bangladesh (BD)
              </div>
              <div style={{ fontSize: '0.86rem' }}>
                {(o.items || []).map((it, idx) => (
                  <div key={idx}>
                    {it.PRODUCT_NAME} × {it.QUANTITY} — {formatBdt(it.LINE_TOTAL_BDT)}
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 8, fontWeight: 700 }}>
                Total: {formatBdt(o.TOTAL_BDT)} · Ref: <code>{o.GATEWAY_REF || 'N/A'}</code>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function SchemaModal({ open, schemaData, onClose }) {
  if (!open) return null;
  const tables = schemaData?.tables || [];
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Database Schema Overview">
        <button type="button" className="icon-close modal-close" onClick={onClose}>&times;</button>
        <div className="gate-badge">ORACLE 12C · SPRING BOOT REST API · {tables.length} TABLES</div>
        <h2 style={{ fontFamily: 'var(--font-serif)', margin: '4px 0 6px' }}>
          Heritage E-Commerce Schema &amp; ERD Inspector
        </h2>
        <p style={{ margin: '0 0 12px', color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
          Live Oracle 12c schema (<code>database/oracle12c/01_schema_oracle12c.sql</code>) mapped to Spring Data JPA entities with Email + Phone OTP verification and BD-only purchase constraints.
        </p>
        <pre className="erd-diagram">
{`[APP_USERS] ──┬──< [USER_SESSIONS] ──< [OTP_VERIFICATIONS] (Email + Phone OTP)
              ├──< [USER_ADDRESSES] (COUNTRY_CODE = 'BD')
              ├──< [SHOPPING_CARTS] ──< [CART_ITEMS] >── [PRODUCTS] <── [PRODUCT_CATEGORIES]
              └──< [ORDERS] ──────────< [ORDER_ITEMS] >─ [PRODUCTS]
                      │
                      └──< [PAYMENT_TRANSACTIONS] (BDT Gateways)`}
        </pre>
        <div className="schema-grid">
          {tables.map((t) => (
            <div className="schema-card" key={t.tableName}>
              <div className="schema-card-head">
                <strong>{t.tableName}</strong>
                <span className="row-pill">{t.rowCount} rows</span>
              </div>
              <div className="schema-cols">
                {(t.columns || []).map((c) => `${c.pk ? '🔑 ' : ''}${c.name}`).join(' · ')}
              </div>
              {(t.foreignKeys || []).length > 0 && (
                <div className="schema-fks">
                  {t.foreignKeys.map((fk, idx) => (
                    <span key={idx}>🔗 {fk.from} → {fk.table}({fk.to})</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
