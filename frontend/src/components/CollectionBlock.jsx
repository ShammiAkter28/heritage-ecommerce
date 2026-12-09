import React from 'react';
import { formatBdt, formatReferencePrice, resolveImageUrl } from '../api/client';

/**
 * Renders a distinct product showcase block (e.g. Heritage Crafts or Herbs & Agro Botanicals)
 * with its own category filter pills, item count badge, and product grid.
 */
export default function CollectionBlock({
  id,
  variant,
  kicker,
  title,
  subtitle,
  allLabel,
  artisanPrefix,
  inspectLabel,
  emptyMessage,
  categories,
  activeCategory,
  onSelectCategory,
  products,
  isBd,
  viewCurrency,
  onInspect,
  onAddToCart
}) {
  const totalInBlock = categories.reduce((sum, cat) => sum + Number(cat.PRODUCT_COUNT || 0), 0);

  return (
    <section id={id} className={`collection-block collection-block--${variant}`} aria-labelledby={`${id}-heading`}>
      <div className="block-header">
        <div>
          <span className="section-kicker block-kicker">{kicker}</span>
          <h3 id={`${id}-heading`} className="block-title">{title}</h3>
          <p className="block-subtitle">{subtitle}</p>
        </div>
        <div className="block-count-pill">
          Showing {products.length} {products.length === 1 ? 'item' : 'items'}
        </div>
      </div>

      <div className="category-pills" role="tablist" aria-label={`${title} categories`}>
        <button
          type="button"
          className={`pill ${activeCategory === 'all' ? 'active' : ''}`}
          onClick={() => onSelectCategory('all')}
        >
          {allLabel} ({totalInBlock})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.SLUG}
            type="button"
            className={`pill ${activeCategory === cat.SLUG ? 'active' : ''}`}
            onClick={() => onSelectCategory(cat.SLUG)}
          >
            {cat.NAME} ({cat.PRODUCT_COUNT})
          </button>
        ))}
      </div>

      <div className="product-grid">
        {products.length === 0 ? (
          <div className="loading-state">{emptyMessage}</div>
        ) : (
          products.map((p) => (
            <article className={`product-card product-card--${variant}`} key={p.PRODUCT_ID}>
              <div className="product-media">
                <img src={resolveImageUrl(p.IMAGE_URL)} alt={p.NAME} loading="lazy" />
                <span className="origin-badge">{p.HERITAGE_ORIGIN}</span>
                <span className="bd-tag">BD Delivery Only</span>
              </div>
              <div className="product-body">
                <div className="product-category">{p.CATEGORY_NAME} · {p.CRAFT_ERA}</div>
                <h4 className="product-title">{p.NAME}</h4>
                <div className="product-artisan">{artisanPrefix} {p.ARTISAN_NAME}</div>
                <div className="product-price-row">
                  <div>
                    <span className="price-bdt">{formatBdt(p.PRICE_BDT)}</span>
                    {p.COMPARE_AT_BDT && <span className="price-compare">{formatBdt(p.COMPARE_AT_BDT)}</span>}
                  </div>
                  <span className="price-ref">{formatReferencePrice(p.PRICE_BDT, viewCurrency)}</span>
                </div>
                <div className="product-actions">
                  <button
                    type="button"
                    className="btn-card-view"
                    onClick={() => onInspect(p.SLUG)}
                  >
                    {inspectLabel}
                  </button>
                  <button
                    type="button"
                    className={`btn-card-cart ${!isBd ? 'locked' : ''}`}
                    disabled={p.STOCK_QTY < 1}
                    onClick={() => onAddToCart(p.PRODUCT_ID)}
                  >
                    {p.STOCK_QTY < 1 ? 'Sold Out' : isBd ? 'Add to Cart' : 'BD Purchase Only'}
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
