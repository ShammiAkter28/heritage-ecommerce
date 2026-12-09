import React from 'react';
import { formatBdt, resolveImageUrl } from '../api/client';

export default function CartDrawer({
  open,
  cart,
  isBd,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onSwitchToBd,
  onProceedCheckout
}) {
  if (!open) return null;

  const items = cart.items || [];
  const dhakaShip = cart.shippingEstimateInsideDhaka ?? 80;

  return (
    <aside
      className="drawer-backdrop"
      aria-hidden="false"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Shopping Cart">
        <div className="drawer-header">
          <div>
            <h3>Your Heritage Cart</h3>
            <p className="drawer-sub">
              {isBd
                ? 'Bangladesh (BD) Delivery Cart · BDT Checkout Active'
                : 'Locked in Worldwide Mode · Switch to BD to Modify or Checkout'}
            </p>
          </div>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close cart">
            &times;
          </button>
        </div>

        <div className="drawer-body">
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 12px', color: 'var(--ink-muted)' }}>
              <p style={{ fontSize: '1rem', marginBottom: 8 }}>Your heritage cart is empty.</p>
              <p style={{ fontSize: '0.85rem' }}>
                {isBd
                  ? 'Select handcrafted pieces from the archive to reserve them for Bangladesh delivery.'
                  : 'You are in Worldwide Showcase mode. Switch to Bangladesh (BD) to add pieces and checkout.'}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div className="cart-item" key={item.CART_ITEM_ID}>
                <img src={resolveImageUrl(item.IMAGE_URL)} alt={item.NAME} />
                <div>
                  <div className="cart-item-title">{item.NAME}</div>
                  <div className="cart-item-meta">
                    {item.HERITAGE_ORIGIN} · {formatBdt(item.CURRENT_PRICE_BDT)}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="qty-controls">
                      <button
                        type="button"
                        disabled={!isBd}
                        onClick={() => onUpdateQty(item.CART_ITEM_ID, item.QUANTITY - 1)}
                      >
                        -
                      </button>
                      <span>{item.QUANTITY}</span>
                      <button
                        type="button"
                        disabled={!isBd}
                        onClick={() => onUpdateQty(item.CART_ITEM_ID, item.QUANTITY + 1)}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="link-btn"
                      style={{ fontSize: '0.8rem', color: 'var(--terracotta)' }}
                      disabled={!isBd}
                      onClick={() => onRemoveItem(item.CART_ITEM_ID)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="summary-line">
              <span>Subtotal</span>
              <strong>{formatBdt(cart.subtotalBdt)}</strong>
            </div>
            <div className="summary-line" style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
              <span>Est. BD Courier (Dhaka / Outside)</span>
              <span>{dhakaShip === 0 ? 'Free (৳15,000+)' : '৳ 80 / ৳ 150'}</span>
            </div>
            <div className="summary-line summary-total">
              <span>Delivery Zone</span>
              <span>Bangladesh (BD) Only</span>
            </div>
            {isBd ? (
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', marginTop: 10 }}
                onClick={onProceedCheckout}
              >
                Proceed to Bangladesh Checkout
              </button>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%', marginTop: 10 }}
                onClick={onSwitchToBd}
              >
                Switch to Bangladesh (BD) to Purchase
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
