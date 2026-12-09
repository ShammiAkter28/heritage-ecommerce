import React, { useEffect, useMemo, useState } from 'react';
import { formatBdt, formatReferencePrice, resolveImageUrl } from '../api/client';
import CollectionBlock from './CollectionBlock';

const CATEGORY_TREE = [
  {
    key: 'fashion',
    label: 'Fashion & Heritage Textiles',
    categorySlugs: ['jamdani-muslin', 'rajshahi-silk'],
    children: [
      {
        slug: 'jamdani-muslin',
        label: 'Jamdani & Muslin',
        subItems: [
          { label: 'Jamdani Saree', query: 'Saree' },
          { label: 'Panjabi Fabric', query: 'Panjabi' }
        ]
      },
      {
        slug: 'rajshahi-silk',
        label: 'Rajshahi Silk',
        subItems: [{ label: 'Dupatta & Stole', query: 'Dupatta' }]
      }
    ]
  },
  {
    key: 'crafts',
    label: 'Home Decor & Artisan Crafts',
    categorySlugs: ['nakshi-kantha', 'terracotta-pottery', 'brass-bell-metal', 'cane-shitalpati'],
    children: [
      { slug: 'nakshi-kantha', label: 'Nakshi Kantha', subItems: [] },
      { slug: 'terracotta-pottery', label: 'Terracotta & Pottery', subItems: [] },
      { slug: 'brass-bell-metal', label: 'Brass & Bell Metal', subItems: [] },
      { slug: 'cane-shitalpati', label: 'Cane & Shitalpati', subItems: [] }
    ]
  },
  {
    key: 'agro',
    label: 'Herbs & Agro Botanicals',
    categorySlugs: ['agro-herbs-botanicals', 'agro-botanical-powders'],
    children: [
      {
        slug: 'agro-herbs-botanicals',
        label: 'Agro Herbs & Fresh Leaves',
        subItems: [
          { label: 'Dried Moringa Leaves', query: 'Dried Moringa' },
          { label: 'Dried Henna Leaves', query: 'Dried Henna' },
          { label: 'Aloe Vera Leaf', query: 'Aloe Vera' },
          { label: 'Fresh Turmeric', query: 'Fresh Turmeric' }
        ]
      },
      {
        slug: 'agro-botanical-powders',
        label: 'Agro Botanical & Spice Powders',
        subItems: [
          { label: 'Moringa Powder', query: 'Moringa Powder' },
          { label: 'Henna Powder', query: 'Henna Powder' },
          { label: 'Turmeric Powder', query: 'Turmeric Powder' },
          { label: 'Beetroot Powder', query: 'Beetroot Powder' }
        ]
      }
    ]
  }
];

function isHerbsSlug(slug = '') {
  return String(slug).startsWith('agro-');
}

export default function ShopCatalogSection({
  categories,
  products,
  searchQuery,
  onSearchChange,
  selectedCategoryFilter,
  onSelectCategoryFilter,
  selectedSubQuery,
  onSelectSubQuery,
  isBd,
  viewCurrency,
  session,
  onSwitchToBd,
  onInspectProduct,
  onAddToCart
}) {
  const maxCatalogPrice = useMemo(() => {
    const prices = products.map((p) => Number(p.PRICE_BDT || 0));
    const maxVal = prices.length ? Math.max(...prices) : 30000;
    return Math.max(1000, Math.ceil(maxVal / 500) * 500);
  }, [products]);

  const [draftMinPrice, setDraftMinPrice] = useState(0);
  const [draftMaxPrice, setDraftMaxPrice] = useState(30000);
  const [appliedMinPrice, setAppliedMinPrice] = useState(0);
  const [appliedMaxPrice, setAppliedMaxPrice] = useState(Infinity);
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState('featured');
  const [expandedGroups, setExpandedGroups] = useState({ fashion: true, crafts: true, agro: true });
  const [expandedCats, setExpandedCats] = useState({ 'jamdani-muslin': true, 'agro-herbs-botanicals': true, 'agro-botanical-powders': true });
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setDraftMaxPrice(maxCatalogPrice);
  }, [maxCatalogPrice]);

  const brandOptions = useMemo(() => {
    const set = new Set(products.map((p) => p.ARTISAN_NAME).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const categoryCountMap = useMemo(() => {
    const map = {};
    for (const c of categories) {
      map[c.SLUG] = Number(c.PRODUCT_COUNT || 0);
    }
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      const price = Number(p.PRICE_BDT || 0);
      if (price < appliedMinPrice || price > appliedMaxPrice) return false;
      if (selectedBrand !== 'all' && p.ARTISAN_NAME !== selectedBrand) return false;

      if (selectedCategoryFilter !== 'all') {
        if (selectedCategoryFilter.startsWith('group:')) {
          const groupKey = selectedCategoryFilter.slice('group:'.length);
          const group = CATEGORY_TREE.find((g) => g.key === groupKey);
          if (group && !group.categorySlugs.includes(p.CATEGORY_SLUG)) return false;
        } else if (p.CATEGORY_SLUG !== selectedCategoryFilter) {
          return false;
        }
      }

      if (selectedSubQuery) {
        const hay = `${p.NAME} ${p.STORY} ${p.MATERIAL}`.toLowerCase();
        if (!hay.includes(selectedSubQuery.toLowerCase())) return false;
      }

      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => Number(a.PRICE_BDT) - Number(b.PRICE_BDT));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => Number(b.PRICE_BDT) - Number(a.PRICE_BDT));
    } else if (sortBy === 'latest') {
      sorted.sort((a, b) => Number(b.PRODUCT_ID) - Number(a.PRODUCT_ID));
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => String(a.NAME).localeCompare(String(b.NAME)));
    } else {
      sorted.sort((a, b) => Number(b.IS_FEATURED || 0) - Number(a.IS_FEATURED || 0) || Number(a.PRODUCT_ID) - Number(b.PRODUCT_ID));
    }
    return sorted;
  }, [products, appliedMinPrice, appliedMaxPrice, selectedBrand, selectedCategoryFilter, selectedSubQuery, sortBy]);

  const craftProducts = useMemo(
    () => filteredProducts.filter((p) => !isHerbsSlug(p.CATEGORY_SLUG)),
    [filteredProducts]
  );
  const herbsProducts = useMemo(
    () => filteredProducts.filter((p) => isHerbsSlug(p.CATEGORY_SLUG)),
    [filteredProducts]
  );

  const craftCategories = useMemo(
    () => categories.filter((c) => !isHerbsSlug(c.SLUG)),
    [categories]
  );
  const herbsCategories = useMemo(
    () => categories.filter((c) => isHerbsSlug(c.SLUG)),
    [categories]
  );

  const hasActiveFilters =
    selectedCategoryFilter !== 'all' ||
    Boolean(selectedSubQuery) ||
    selectedBrand !== 'all' ||
    appliedMinPrice > 0 ||
    appliedMaxPrice < maxCatalogPrice ||
    Boolean(searchQuery);

  function resetAllFilters() {
    onSelectCategoryFilter('all');
    onSelectSubQuery('');
    onSearchChange('');
    setSelectedBrand('all');
    setDraftMinPrice(0);
    setDraftMaxPrice(maxCatalogPrice);
    setAppliedMinPrice(0);
    setAppliedMaxPrice(Infinity);
    setSortBy('featured');
  }

  function applyPriceFilter() {
    const low = Math.min(draftMinPrice, draftMaxPrice);
    const high = Math.max(draftMinPrice, draftMaxPrice);
    setDraftMinPrice(low);
    setDraftMaxPrice(high);
    setAppliedMinPrice(low);
    setAppliedMaxPrice(high >= maxCatalogPrice ? Infinity : high);
  }

  const activeHeading = useMemo(() => {
    if (selectedSubQuery) return selectedSubQuery;
    if (selectedCategoryFilter === 'all') return 'All Heritage & Botanicals';
    if (selectedCategoryFilter.startsWith('group:')) {
      const g = CATEGORY_TREE.find((x) => `group:${x.key}` === selectedCategoryFilter);
      return g ? g.label : 'Archive';
    }
    const cat = categories.find((c) => c.SLUG === selectedCategoryFilter);
    return cat ? cat.NAME : 'Archive';
  }, [selectedCategoryFilter, selectedSubQuery, categories]);

  const minPercent = Math.min(100, Math.round((Math.min(draftMinPrice, draftMaxPrice) / maxCatalogPrice) * 100));
  const maxPercent = Math.min(100, Math.round((Math.max(draftMinPrice, draftMaxPrice) / maxCatalogPrice) * 100));

  return (
    <section className="collection-section" id="collection">
      <div className="container">
        <div className="shop-breadcrumb-row">
          <div className="shop-breadcrumb">
            <button type="button" className="link-btn" onClick={resetAllFilters}>Home</button>
            <span>/</span>
            <span>Heritage &amp; Agro Archive</span>
            {selectedCategoryFilter !== 'all' && (
              <>
                <span>/</span>
                <strong>{activeHeading}</strong>
              </>
            )}
          </div>
          <button
            type="button"
            className="btn-outline shop-mobile-filter-btn"
            onClick={() => setMobileFiltersOpen((v) => !v)}
          >
            {mobileFiltersOpen ? 'Hide Filters' : '☰ Filter & Categories'}
          </button>
        </div>

        <div className="shop-layout">
          {/* Left Filter Sidebar (Diamu-inspired) */}
          <aside className={`shop-sidebar ${mobileFiltersOpen ? 'open' : ''}`} aria-label="Catalog Filters">
            <div className="filter-widget">
              <h3 className="filter-title">Filter By Price</h3>
              <div className="filter-underline" />
              <div className="price-slider-wrap">
                <div className="price-slider-track">
                  <div
                    className="price-slider-fill"
                    style={{ left: `${minPercent}%`, width: `${Math.max(0, maxPercent - minPercent)}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={maxCatalogPrice}
                  step={100}
                  value={draftMinPrice}
                  aria-label="Minimum price"
                  onChange={(e) => setDraftMinPrice(Math.min(Number(e.target.value), draftMaxPrice))}
                />
                <input
                  type="range"
                  min={0}
                  max={maxCatalogPrice}
                  step={100}
                  value={draftMaxPrice}
                  aria-label="Maximum price"
                  onChange={(e) => setDraftMaxPrice(Math.max(Number(e.target.value), draftMinPrice))}
                />
              </div>
              <div className="price-filter-footer">
                <button type="button" className="btn-filter-pill" onClick={applyPriceFilter}>
                  FILTER
                </button>
                <span className="price-range-label">
                  Price: <strong>{formatBdt(draftMinPrice)}</strong> — <strong>{formatBdt(draftMaxPrice)}</strong>
                </span>
              </div>
            </div>

            <div className="filter-widget">
              <h3 className="filter-title">Filter By Artisan / Brand</h3>
              <div className="filter-underline" />
              <select
                className="brand-filter-select"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                aria-label="Filter by artisan or collective"
              >
                <option value="all">Any Artisan / Collective</option>
                {brandOptions.map((brand) => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>

            <div className="filter-widget">
              <h3 className="filter-title">Filter By Categories</h3>
              <div className="filter-underline" />

              <div className="cat-tree">
                <button
                  type="button"
                  className={`cat-tree-all ${selectedCategoryFilter === 'all' && !selectedSubQuery ? 'active' : ''}`}
                  onClick={() => {
                    onSelectCategoryFilter('all');
                    onSelectSubQuery('');
                  }}
                >
                  <span>All Categories</span>
                  <span>({products.length})</span>
                </button>

                {CATEGORY_TREE.map((group) => {
                  const isExpanded = Boolean(expandedGroups[group.key]);
                  const groupCount = group.categorySlugs.reduce((sum, s) => sum + (categoryCountMap[s] || 0), 0);
                  const isGroupActive = selectedCategoryFilter === `group:${group.key}`;
                  return (
                    <div className="cat-tree-group" key={group.key}>
                      <div className="cat-tree-row">
                        <button
                          type="button"
                          className={`cat-tree-link cat-tree-parent ${isGroupActive ? 'active' : ''}`}
                          onClick={() => {
                            onSelectCategoryFilter(`group:${group.key}`);
                            onSelectSubQuery('');
                          }}
                        >
                          {group.label} <span className="cat-count">({groupCount})</span>
                        </button>
                        <button
                          type="button"
                          className="cat-chevron-btn"
                          aria-label={`Toggle ${group.label}`}
                          onClick={() => setExpandedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))}
                        >
                          {isExpanded ? '⌃' : '⌄'}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="cat-tree-children">
                          {group.children.map((cat) => {
                            const hasSubs = cat.subItems && cat.subItems.length > 0;
                            const catExpanded = Boolean(expandedCats[cat.slug]);
                            const isCatActive = selectedCategoryFilter === cat.slug && !selectedSubQuery;
                            return (
                              <div key={cat.slug} className="cat-child-wrap">
                                <div className="cat-tree-row">
                                  <button
                                    type="button"
                                    className={`cat-tree-link ${isCatActive ? 'active' : ''}`}
                                    onClick={() => {
                                      onSelectCategoryFilter(cat.slug);
                                      onSelectSubQuery('');
                                    }}
                                  >
                                    {cat.label} <span className="cat-count">({categoryCountMap[cat.slug] || 0})</span>
                                  </button>
                                  {hasSubs && (
                                    <button
                                      type="button"
                                      className="cat-chevron-btn"
                                      aria-label={`Toggle ${cat.label}`}
                                      onClick={() => setExpandedCats((prev) => ({ ...prev, [cat.slug]: !prev[cat.slug] }))}
                                    >
                                      {catExpanded ? '⌃' : '⌄'}
                                    </button>
                                  )}
                                </div>

                                {hasSubs && catExpanded && (
                                  <div className="cat-sub-list">
                                    {cat.subItems.map((sub) => (
                                      <button
                                        key={sub.label}
                                        type="button"
                                        className={`cat-sub-link ${selectedSubQuery === sub.query ? 'active' : ''}`}
                                        onClick={() => {
                                          onSelectCategoryFilter(cat.slug);
                                          onSelectSubQuery(sub.query);
                                        }}
                                      >
                                        {sub.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Product Results Area */}
          <div className="shop-results">
            <div className="shop-results-toolbar">
              <div>
                <span className="section-kicker">Curated Heritage &amp; Botanical Archive</span>
                <h2 className="shop-results-title">{activeHeading}</h2>
              </div>
              <div className="shop-toolbar-controls">
                <span className="results-count-text">
                  {filteredProducts.length === 0
                    ? 'Showing 0 results'
                    : `Showing 1–${filteredProducts.length} of ${filteredProducts.length} results`}
                </span>
                <div className="search-box search-box-compact">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search Jamdani, Moringa, Henna…"
                    aria-label="Search heritage products"
                  />
                </div>
                <select
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="featured">Sort by featured</option>
                  <option value="latest">Sort by latest</option>
                  <option value="price-asc">Sort by price: low to high</option>
                  <option value="price-desc">Sort by price: high to low</option>
                  <option value="name-asc">Sort by name: A–Z</option>
                </select>
                {hasActiveFilters && (
                  <button type="button" className="btn-outline btn-clear-filters" onClick={resetAllFilters}>
                    Reset
                  </button>
                )}
              </div>
            </div>

            {!isBd && session && (
              <div className="region-notice-bar">
                <div>
                  <strong>Worldwide Museum View Active ({session.countryName} ({session.countryCode})):</strong> You can
                  freely inspect every piece, material specification, and artisan story.{' '}
                  <em>Add to Cart and Product Purchase are restricted to Bangladesh (BD).</em>
                </div>
                <button type="button" className="btn-small-light" onClick={onSwitchToBd}>
                  Switch to Bangladesh (BD)
                </button>
              </div>
            )}

            {selectedCategoryFilter === 'all' && !selectedSubQuery ? (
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
                  emptyMessage="No heritage craft pieces matched your price/brand filter."
                  categories={craftCategories}
                  activeCategory="all"
                  onSelectCategory={(slug) => onSelectCategoryFilter(slug === 'all' ? 'group:crafts' : slug)}
                  products={craftProducts}
                  isBd={isBd}
                  viewCurrency={viewCurrency}
                  onInspect={onInspectProduct}
                  onAddToCart={onAddToCart}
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
                  emptyMessage="No herbs or botanical products matched your price/brand filter."
                  categories={herbsCategories}
                  activeCategory="all"
                  onSelectCategory={(slug) => onSelectCategoryFilter(slug === 'all' ? 'group:agro' : slug)}
                  products={herbsProducts}
                  isBd={isBd}
                  viewCurrency={viewCurrency}
                  onInspect={onInspectProduct}
                  onAddToCart={onAddToCart}
                />
              </div>
            ) : (
              <div className="product-grid">
                {filteredProducts.length === 0 ? (
                  <div className="loading-state">
                    No products matched your selected filters.{' '}
                    <button type="button" className="link-btn" onClick={resetAllFilters}>
                      Reset all filters
                    </button>
                  </div>
                ) : (
                  filteredProducts.map((p) => (
                    <article
                      className={`product-card ${isHerbsSlug(p.CATEGORY_SLUG) ? 'product-card--herbs' : 'product-card--craft'}`}
                      key={p.PRODUCT_ID}
                    >
                      <div className="product-media">
                        <img src={resolveImageUrl(p.IMAGE_URL)} alt={p.NAME} loading="lazy" />
                        <span className="origin-badge">{p.HERITAGE_ORIGIN}</span>
                        <span className="bd-tag">BD Delivery Only</span>
                      </div>
                      <div className="product-body">
                        <div className="product-category">{p.CATEGORY_NAME} · {p.CRAFT_ERA}</div>
                        <h4 className="product-title">{p.NAME}</h4>
                        <div className="product-artisan">
                          {isHerbsSlug(p.CATEGORY_SLUG) ? 'Harvested / Milled by' : 'Crafted by'} {p.ARTISAN_NAME}
                        </div>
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
                            onClick={() => onInspectProduct(p.SLUG)}
                          >
                            {isHerbsSlug(p.CATEGORY_SLUG) ? 'Botanical Story' : 'Craft Story'}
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
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
