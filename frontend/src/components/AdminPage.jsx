import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch, formatBdt, resolveImageUrl } from '../api/client';
import {
  BD_DISTRICTS_BY_DIVISION,
  BD_DIVISIONS,
  BD_POSTAL_CODE_BY_DISTRICT
} from '../data/bdLocations';

const IMAGE_PRESETS = [
  { label: 'Jamdani Saree', url: '/images/jamdani-saree.jpg' },
  { label: 'Nakshi Kantha', url: '/images/nakshi-kantha.jpg' },
  { label: 'Rajshahi Silk', url: '/images/rajshahi-silk.svg' },
  { label: 'Terracotta Amphora', url: '/images/terracotta-vase.svg' },
  { label: 'Brass Pradip Lamp', url: '/images/brass-lamp.jpg' },
  { label: 'Shitalpati Cool Mat', url: '/images/shitalpati-mat.jpg' },
  { label: 'Jamdani Panjabi', url: '/images/jamdani-panjabi.jpg' },
  { label: 'Kansa Thali Set', url: '/images/kansa-thali.jpg' },
  { label: 'Dried Moringa Leaves', url: '/images/dried-moringa-leaves.jpg' },
  { label: 'Moringa Powder', url: '/images/moringa-powder.jpg' },
  { label: 'Dried Henna Leaves', url: '/images/dried-henna-leaves.jpg' },
  { label: 'Henna Powder', url: '/images/henna-powder.jpg' },
  { label: 'Aloe Vera Leaf', url: '/images/aloe-vera-leaf.jpg' },
  { label: 'Fresh Turmeric', url: '/images/fresh-turmeric.jpg' },
  { label: 'Turmeric Powder', url: '/images/turmeric-powder.jpg' },
  { label: 'Beetroot Powder', url: '/images/beetroot-powder.jpg' }
];

export default function AdminPage({ categories, onToast, onOpenSchema, onOpenCustomerPage }) {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);

  // New product form
  const [prodForm, setProdForm] = useState({
    categoryId: categories[0]?.CATEGORY_ID || 1,
    name: '',
    sku: '',
    priceBdt: '',
    compareAtBdt: '',
    stockQty: '20',
    artisanName: '',
    heritageOrigin: 'Dhaka, Bangladesh',
    craftEra: 'Heritage / Agro Archive',
    material: '',
    dimensions: '',
    imageUrl: '/images/dried-moringa-leaves.jpg',
    story: '',
    isActive: true
  });

  // Inline product edit state
  const [editingProdId, setEditingProdId] = useState(null);
  const [editProdValues, setEditProdValues] = useState({ name: '', priceBdt: '', stockQty: '' });

  // New courier form
  const [courierForm, setCourierForm] = useState({
    name: '',
    code: '',
    baseChargeBdt: '100',
    supportsCod: true,
    isActive: true
  });

  // Zone filter + new/upsert zone form + bulk division update
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [zoneForm, setZoneForm] = useState({
    division: 'Dhaka',
    district: 'Dhaka',
    postalCode: '1000',
    courierId: '',
    deliveryChargeBdt: '80',
    freeOverBdt: '15000',
    policyNote: '',
    isActive: true
  });
  const [zoneEdits, setZoneEdits] = useState({});
  const [bulkCourierId, setBulkCourierId] = useState('');
  const [bulkCharge, setBulkCharge] = useState('150');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, zRes] = await Promise.all([
        apiFetch('/api/admin/products'),
        apiFetch('/api/admin/couriers'),
        apiFetch('/api/admin/zones')
      ]);
      setProducts(pRes.products || []);
      const courierList = cRes.couriers || [];
      setCouriers(courierList);
      setZones(zRes.zones || []);
      if (courierList.length > 0) {
        setZoneForm((prev) => ({ ...prev, courierId: prev.courierId || String(courierList[0].COURIER_ID) }));
        setBulkCourierId((prev) => prev || String(courierList[0].COURIER_ID));
      }
    } catch (err) {
      onToast(err.message, true);
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (categories.length > 0 && !prodForm.categoryId) {
      setProdForm((prev) => ({ ...prev, categoryId: categories[0].CATEGORY_ID }));
    }
  }, [categories, prodForm.categoryId]);

  const activeProductsCount = useMemo(() => products.filter((p) => p.IS_ACTIVE !== 0).length, [products]);
  const inactiveProductsCount = products.length - activeProductsCount;
  const activeCouriersCount = useMemo(() => couriers.filter((c) => c.IS_ACTIVE !== 0).length, [couriers]);
  const activeZonesCount = useMemo(() => zones.filter((z) => z.IS_ACTIVE !== 0).length, [zones]);

  const filteredZones = useMemo(() => {
    if (divisionFilter === 'all') return zones;
    return zones.filter((z) => z.DIVISION === divisionFilter);
  }, [zones, divisionFilter]);

  async function handleAddProduct(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...prodForm,
          categoryId: Number(prodForm.categoryId),
          priceBdt: Number(prodForm.priceBdt),
          compareAtBdt: prodForm.compareAtBdt ? Number(prodForm.compareAtBdt) : null,
          stockQty: Number(prodForm.stockQty || 0)
        })
      });
      setProducts((prev) => [res.product, ...prev]);
      setProdForm((prev) => ({
        ...prev,
        name: '',
        sku: '',
        priceBdt: '',
        compareAtBdt: '',
        artisanName: '',
        material: '',
        dimensions: '',
        story: ''
      }));
      onToast(`Added "${res.product.NAME}" to catalog.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleToggleProductActive(prod) {
    try {
      const nextActive = prod.IS_ACTIVE === 0 ? 1 : 0;
      const res = await apiFetch(`/api/admin/products/${prod.PRODUCT_ID}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive === 1 })
      });
      setProducts((prev) => prev.map((p) => (p.PRODUCT_ID === prod.PRODUCT_ID ? res.product : p)));
      onToast(`${prod.NAME} marked ${nextActive ? 'Active (visible on Customer Page)' : 'Inactive (hidden from Customer Page)'}.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleSaveProductEdit(productId) {
    try {
      const res = await apiFetch(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editProdValues.name,
          priceBdt: Number(editProdValues.priceBdt),
          stockQty: Number(editProdValues.stockQty)
        })
      });
      setProducts((prev) => prev.map((p) => (p.PRODUCT_ID === productId ? res.product : p)));
      setEditingProdId(null);
      onToast(`Updated ${res.product.NAME}.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleDeleteProduct(prod) {
    try {
      const res = await apiFetch(`/api/admin/products/${prod.PRODUCT_ID}`, { method: 'DELETE' });
      if (res.archived) {
        setProducts((prev) => prev.map((p) => (p.PRODUCT_ID === prod.PRODUCT_ID ? { ...p, IS_ACTIVE: 0 } : p)));
      } else {
        setProducts((prev) => prev.filter((p) => p.PRODUCT_ID !== prod.PRODUCT_ID));
      }
      onToast(res.message || 'Product removed.');
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleAddCourier(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/couriers', {
        method: 'POST',
        body: JSON.stringify({
          name: courierForm.name,
          code: courierForm.code || undefined,
          baseChargeBdt: Number(courierForm.baseChargeBdt || 100),
          supportsCod: courierForm.supportsCod,
          isActive: courierForm.isActive
        })
      });
      setCouriers((prev) => [...prev, res.courier]);
      setCourierForm({ name: '', code: '', baseChargeBdt: '100', supportsCod: true, isActive: true });
      onToast(`Courier "${res.courier.NAME}" added.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleToggleCourier(c) {
    try {
      const res = await apiFetch(`/api/admin/couriers/${c.COURIER_ID}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: c.IS_ACTIVE === 0 })
      });
      setCouriers((prev) => prev.map((x) => (x.COURIER_ID === c.COURIER_ID ? res.courier : x)));
      onToast(`${c.NAME} marked ${res.courier.IS_ACTIVE ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleDeleteCourier(c) {
    try {
      await apiFetch(`/api/admin/couriers/${c.COURIER_ID}`, { method: 'DELETE' });
      setCouriers((prev) => prev.filter((x) => x.COURIER_ID !== c.COURIER_ID));
      setZones((prev) => prev.map((z) => (z.COURIER_ID === c.COURIER_ID ? { ...z, COURIER_ID: null, COURIER_NAME: null } : z)));
      onToast(`${c.NAME} deleted.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleSaveZoneForm(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/zones', {
        method: 'POST',
        body: JSON.stringify({
          division: zoneForm.division,
          district: zoneForm.district,
          postalCode: zoneForm.postalCode,
          courierId: zoneForm.courierId ? Number(zoneForm.courierId) : null,
          deliveryChargeBdt: Number(zoneForm.deliveryChargeBdt || 0),
          freeOverBdt: zoneForm.freeOverBdt ? Number(zoneForm.freeOverBdt) : null,
          policyNote: zoneForm.policyNote,
          isActive: zoneForm.isActive
        })
      });
      setZones((prev) => {
        const idx = prev.findIndex((z) => z.ZONE_ID === res.zone.ZONE_ID || (z.DIVISION === res.zone.DIVISION && z.DISTRICT === res.zone.DISTRICT));
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = res.zone;
          return next;
        }
        return [...prev, res.zone];
      });
      onToast(`Saved delivery policy for ${res.zone.DISTRICT} (${res.zone.POSTAL_CODE}).`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleToggleZoneActive(zone) {
    try {
      const res = await apiFetch(`/api/admin/zones/${zone.ZONE_ID}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: zone.IS_ACTIVE === 0 })
      });
      setZones((prev) => prev.map((z) => (z.ZONE_ID === zone.ZONE_ID ? res.zone : z)));
      onToast(`${zone.DISTRICT} delivery zone ${res.zone.IS_ACTIVE ? 'Activated' : 'Inactivated'}.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleSaveZoneRow(zone) {
    const draft = zoneEdits[zone.ZONE_ID] || {};
    try {
      const res = await apiFetch(`/api/admin/zones/${zone.ZONE_ID}`, {
        method: 'PATCH',
        body: JSON.stringify({
          postalCode: draft.postalCode ?? zone.POSTAL_CODE,
          courierId: draft.courierId !== undefined ? (draft.courierId ? Number(draft.courierId) : null) : zone.COURIER_ID,
          deliveryChargeBdt: draft.deliveryChargeBdt !== undefined ? Number(draft.deliveryChargeBdt) : zone.DELIVERY_CHARGE_BDT
        })
      });
      setZones((prev) => prev.map((z) => (z.ZONE_ID === zone.ZONE_ID ? res.zone : z)));
      setZoneEdits((prev) => {
        const copy = { ...prev };
        delete copy[zone.ZONE_ID];
        return copy;
      });
      onToast(`Updated ${zone.DISTRICT}: ${res.zone.POSTAL_CODE} · ${res.zone.COURIER_NAME || 'No courier'} · ${formatBdt(res.zone.DELIVERY_CHARGE_BDT)}.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  async function handleBulkDivisionUpdate(payload) {
    if (divisionFilter === 'all') {
      onToast('Select a specific division pill first to apply a division-wide policy.', true);
      return;
    }
    try {
      const res = await apiFetch('/api/admin/zones/bulk-division', {
        method: 'PATCH',
        body: JSON.stringify({ division: divisionFilter, ...payload })
      });
      const updatedById = Object.fromEntries((res.zones || []).map((z) => [z.ZONE_ID, z]));
      setZones((prev) => prev.map((z) => updatedById[z.ZONE_ID] || z));
      onToast(`Applied policy update to all districts in ${divisionFilter} Division.`);
    } catch (err) {
      onToast(err.message, true);
    }
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar" aria-label="Admin Navigation">
        <div className="admin-brand">
          <span className="brand-emblem" aria-hidden="true">❖</span>
          <div>
            <div className="brand-title" style={{ color: '#faf6ee', fontSize: '1.12rem' }}>
              SHAMMII&apos;S ARCHIVE
            </div>
            <div className="brand-subtitle" style={{ color: '#f3c87b' }}>
              Admin Level Console
            </div>
          </div>
        </div>

        <div className="admin-nav-group">
          <div className="admin-nav-heading">Setup</div>
          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <span>New Product &amp; Catalog</span>
            <span className="admin-nav-count">{products.length}</span>
          </button>
          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'couriers' ? 'active' : ''}`}
            onClick={() => setActiveTab('couriers')}
          >
            <span>Courier Service Entry</span>
            <span className="admin-nav-count">{couriers.length}</span>
          </button>
          <button
            type="button"
            className={`admin-nav-item ${activeTab === 'zones' ? 'active' : ''}`}
            onClick={() => setActiveTab('zones')}
          >
            <span>Division / District &amp; Charge</span>
            <span className="admin-nav-count">{zones.length}</span>
          </button>
          <button
            type="button"
            className="admin-nav-item"
            onClick={onOpenSchema}
          >
            <span>DB Schema Inspector</span>
            <span className="admin-nav-count">13</span>
          </button>
        </div>

        <div className="admin-nav-group">
          <div className="admin-nav-heading">Products</div>
          <button
            type="button"
            className="admin-nav-item admin-nav-customer"
            onClick={onOpenCustomerPage}
          >
            <span>Customer Page</span>
            <span className="admin-nav-badge">Live Storefront ↗</span>
          </button>
        </div>

        <div className="admin-sidebar-note">
          Changes saved here immediately sync to the <strong>Customer Page</strong> and Bangladesh Checkout.
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="section-kicker">Admin Level · Store &amp; Logistics Control</span>
            <h1 className="admin-page-title">
              {activeTab === 'products'
                ? 'Setup › New Product, Active/Inactive & Delete'
                : activeTab === 'couriers'
                ? 'Setup › Courier Service Name Entry'
                : 'Setup › Division, District, Post Code & Courier Charge Policy'}
            </h1>
          </div>
          <button type="button" className="btn-primary" onClick={onOpenCustomerPage}>
            Open Customer Page ↗
          </button>
        </header>

        <section className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Active Products</span>
            <strong>{activeProductsCount}</strong>
            <span className="admin-kpi-sub">{inactiveProductsCount} inactive hidden from customers</span>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">Courier Services</span>
            <strong>{activeCouriersCount} / {couriers.length}</strong>
            <span className="admin-kpi-sub">Active logistics partners</span>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">BD Delivery Zones</span>
            <strong>{activeZonesCount} / {zones.length}</strong>
            <span className="admin-kpi-sub">Division + District + Post Code policies</span>
          </div>
        </section>

        {loading ? (
          <div className="loading-state">Loading admin records…</div>
        ) : activeTab === 'products' ? (
          <div className="admin-stack">
            <section className="admin-panel-card">
              <h2>Add New Product</h2>
              <form className="admin-form-grid" onSubmit={handleAddProduct}>
                <div className="form-field">
                  <label>Category</label>
                  <select
                    required
                    value={prodForm.categoryId}
                    onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c.CATEGORY_ID} value={c.CATEGORY_ID}>{c.NAME}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Product Name</label>
                  <input
                    required
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    placeholder="e.g. Organic Neem Leaf Powder"
                  />
                </div>
                <div className="form-field">
                  <label>SKU (Optional)</label>
                  <input
                    value={prodForm.sku}
                    onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                    placeholder="Auto-generated if blank"
                  />
                </div>
                <div className="form-field">
                  <label>Price (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodForm.priceBdt}
                    onChange={(e) => setProdForm({ ...prodForm, priceBdt: e.target.value })}
                    placeholder="550"
                  />
                </div>
                <div className="form-field">
                  <label>Compare-At Price (BDT, Optional)</label>
                  <input
                    type="number"
                    min="0"
                    value={prodForm.compareAtBdt}
                    onChange={(e) => setProdForm({ ...prodForm, compareAtBdt: e.target.value })}
                    placeholder="680"
                  />
                </div>
                <div className="form-field">
                  <label>Stock Qty</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={prodForm.stockQty}
                    onChange={(e) => setProdForm({ ...prodForm, stockQty: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Artisan / Agro Collective</label>
                  <input
                    value={prodForm.artisanName}
                    onChange={(e) => setProdForm({ ...prodForm, artisanName: e.target.value })}
                    placeholder="e.g. Rajshahi Agro Guild"
                  />
                </div>
                <div className="form-field">
                  <label>Origin Location</label>
                  <input
                    value={prodForm.heritageOrigin}
                    onChange={(e) => setProdForm({ ...prodForm, heritageOrigin: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Product Image Preset</label>
                  <select
                    value={prodForm.imageUrl}
                    onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                  >
                    {IMAGE_PRESETS.map((img) => (
                      <option key={img.url} value={img.url}>{img.label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Material / Grade</label>
                  <input
                    value={prodForm.material}
                    onChange={(e) => setProdForm({ ...prodForm, material: e.target.value })}
                    placeholder="e.g. 100% sun-dried organic"
                  />
                </div>
                <div className="form-field">
                  <label>Dimensions / Pack Size</label>
                  <input
                    value={prodForm.dimensions}
                    onChange={(e) => setProdForm({ ...prodForm, dimensions: e.target.value })}
                    placeholder="e.g. 250g pouch"
                  />
                </div>
                <div className="form-field">
                  <label>Initial Status</label>
                  <select
                    value={prodForm.isActive ? '1' : '0'}
                    onChange={(e) => setProdForm({ ...prodForm, isActive: e.target.value === '1' })}
                  >
                    <option value="1">Active (Show on Customer Page)</option>
                    <option value="0">Inactive (Hidden)</option>
                  </select>
                </div>
                <div className="form-field full">
                  <label>Craft / Botanical Story</label>
                  <textarea
                    rows={2}
                    value={prodForm.story}
                    onChange={(e) => setProdForm({ ...prodForm, story: e.target.value })}
                    placeholder="Describe origin, harvest, or weaving craft…"
                  />
                </div>
                <div className="form-field full" style={{ marginBottom: 0 }}>
                  <button type="submit" className="btn-primary">Add New Product</button>
                </div>
              </form>
            </section>

            <section className="admin-panel-card">
              <h2>Catalog Management ({products.length} Products)</h2>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price (BDT)</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => {
                      const isEditing = editingProdId === p.PRODUCT_ID;
                      const isActive = p.IS_ACTIVE !== 0;
                      return (
                        <tr key={p.PRODUCT_ID} className={!isActive ? 'row-inactive' : ''}>
                          <td>
                            <div className="admin-prod-cell">
                              <img src={resolveImageUrl(p.IMAGE_URL)} alt={p.NAME} />
                              <div>
                                {isEditing ? (
                                  <input
                                    className="admin-inline-input"
                                    value={editProdValues.name}
                                    onChange={(e) => setEditProdValues({ ...editProdValues, name: e.target.value })}
                                  />
                                ) : (
                                  <strong>{p.NAME}</strong>
                                )}
                                <div className="admin-muted">{p.SKU} · {p.HERITAGE_ORIGIN}</div>
                              </div>
                            </div>
                          </td>
                          <td>{p.CATEGORY_NAME}</td>
                          <td>
                            {isEditing ? (
                              <input
                                type="number"
                                className="admin-inline-input admin-inline-num"
                                value={editProdValues.priceBdt}
                                onChange={(e) => setEditProdValues({ ...editProdValues, priceBdt: e.target.value })}
                              />
                            ) : (
                              formatBdt(p.PRICE_BDT)
                            )}
                          </td>
                          <td>
                            {isEditing ? (
                              <input
                                type="number"
                                className="admin-inline-input admin-inline-num"
                                value={editProdValues.stockQty}
                                onChange={(e) => setEditProdValues({ ...editProdValues, stockQty: e.target.value })}
                              />
                            ) : (
                              p.STOCK_QTY
                            )}
                          </td>
                          <td>
                            <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
                              {isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              {isEditing ? (
                                <>
                                  <button type="button" className="btn-mini btn-mini-save" onClick={() => handleSaveProductEdit(p.PRODUCT_ID)}>
                                    Save
                                  </button>
                                  <button type="button" className="btn-mini" onClick={() => setEditingProdId(null)}>
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="btn-mini"
                                    onClick={() => {
                                      setEditingProdId(p.PRODUCT_ID);
                                      setEditProdValues({
                                        name: p.NAME,
                                        priceBdt: String(p.PRICE_BDT),
                                        stockQty: String(p.STOCK_QTY)
                                      });
                                    }}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className={`btn-mini ${isActive ? 'btn-mini-warn' : 'btn-mini-save'}`}
                                    onClick={() => handleToggleProductActive(p)}
                                  >
                                    {isActive ? 'Set Inactive' : 'Set Active'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn-mini btn-mini-danger"
                                    onClick={() => handleDeleteProduct(p)}
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : activeTab === 'couriers' ? (
          <div className="admin-stack">
            <section className="admin-panel-card">
              <h2>Add Courier Service</h2>
              <form className="admin-form-grid" onSubmit={handleAddCourier}>
                <div className="form-field">
                  <label>Courier Service Name</label>
                  <input
                    required
                    value={courierForm.name}
                    onChange={(e) => setCourierForm({ ...courierForm, name: e.target.value })}
                    placeholder="e.g. eCourier Bangladesh"
                  />
                </div>
                <div className="form-field">
                  <label>Short Code (Optional)</label>
                  <input
                    value={courierForm.code}
                    onChange={(e) => setCourierForm({ ...courierForm, code: e.target.value })}
                    placeholder="e.g. ECOURIER"
                  />
                </div>
                <div className="form-field">
                  <label>Base Charge (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={courierForm.baseChargeBdt}
                    onChange={(e) => setCourierForm({ ...courierForm, baseChargeBdt: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>COD Supported</label>
                  <select
                    value={courierForm.supportsCod ? '1' : '0'}
                    onChange={(e) => setCourierForm({ ...courierForm, supportsCod: e.target.value === '1' })}
                  >
                    <option value="1">Yes — Cash on Delivery Enabled</option>
                    <option value="0">No — Prepaid Only</option>
                  </select>
                </div>
                <div className="form-field full" style={{ marginBottom: 0 }}>
                  <button type="submit" className="btn-primary">Add Courier Service</button>
                </div>
              </form>
            </section>

            <section className="admin-panel-card">
              <h2>Registered Courier Services ({couriers.length})</h2>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Courier Name</th>
                      <th>Code</th>
                      <th>Base Charge</th>
                      <th>COD</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {couriers.map((c) => {
                      const active = c.IS_ACTIVE !== 0;
                      return (
                        <tr key={c.COURIER_ID} className={!active ? 'row-inactive' : ''}>
                          <td><strong>{c.NAME}</strong></td>
                          <td><code>{c.CODE}</code></td>
                          <td>{formatBdt(c.BASE_CHARGE_BDT)}</td>
                          <td>{c.SUPPORTS_COD ? 'Yes' : 'No'}</td>
                          <td>
                            <span className={`status-pill ${active ? 'active' : 'inactive'}`}>
                              {active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className={`btn-mini ${active ? 'btn-mini-warn' : 'btn-mini-save'}`}
                                onClick={() => handleToggleCourier(c)}
                              >
                                {active ? 'Set Inactive' : 'Set Active'}
                              </button>
                              <button
                                type="button"
                                className="btn-mini btn-mini-danger"
                                onClick={() => handleDeleteCourier(c)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <div className="admin-stack">
            <section className="admin-panel-card">
              <h2>Map Division, District, Post Code &amp; Courier Charge</h2>
              <form className="admin-form-grid" onSubmit={handleSaveZoneForm}>
                <div className="form-field">
                  <label>Division</label>
                  <select
                    value={zoneForm.division}
                    onChange={(e) => {
                      const div = e.target.value;
                      const list = BD_DISTRICTS_BY_DIVISION[div] || [];
                      const dist = list[0] || '';
                      setZoneForm({
                        ...zoneForm,
                        division: div,
                        district: dist,
                        postalCode: BD_POSTAL_CODE_BY_DISTRICT[dist] || '1000'
                      });
                    }}
                  >
                    {BD_DIVISIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>District</label>
                  <select
                    value={zoneForm.district}
                    onChange={(e) => {
                      const dist = e.target.value;
                      setZoneForm({
                        ...zoneForm,
                        district: dist,
                        postalCode: BD_POSTAL_CODE_BY_DISTRICT[dist] || zoneForm.postalCode
                      });
                    }}
                  >
                    {(BD_DISTRICTS_BY_DIVISION[zoneForm.division] || []).map((dist) => (
                      <option key={dist} value={dist}>{dist}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Post Code (4 Digits)</label>
                  <input
                    required
                    pattern="\d{4}"
                    maxLength={4}
                    value={zoneForm.postalCode}
                    onChange={(e) => setZoneForm({ ...zoneForm, postalCode: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Mapped Courier Service</label>
                  <select
                    value={zoneForm.courierId}
                    onChange={(e) => setZoneForm({ ...zoneForm, courierId: e.target.value })}
                  >
                    <option value="">-- Select Courier --</option>
                    {couriers.map((c) => (
                      <option key={c.COURIER_ID} value={c.COURIER_ID}>
                        {c.NAME} {c.IS_ACTIVE === 0 ? '(Inactive)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Courier Charge (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={zoneForm.deliveryChargeBdt}
                    onChange={(e) => setZoneForm({ ...zoneForm, deliveryChargeBdt: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Free Delivery Above (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    value={zoneForm.freeOverBdt}
                    onChange={(e) => setZoneForm({ ...zoneForm, freeOverBdt: e.target.value })}
                    placeholder="15000"
                  />
                </div>
                <div className="form-field">
                  <label>Zone Policy Status</label>
                  <select
                    value={zoneForm.isActive ? '1' : '0'}
                    onChange={(e) => setZoneForm({ ...zoneForm, isActive: e.target.value === '1' })}
                  >
                    <option value="1">Active Delivery Zone</option>
                    <option value="0">Inactive (Delivery Paused)</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Policy Note</label>
                  <input
                    value={zoneForm.policyNote}
                    onChange={(e) => setZoneForm({ ...zoneForm, policyNote: e.target.value })}
                    placeholder="e.g. Same-day / 48h delivery"
                  />
                </div>
                <div className="form-field full" style={{ marginBottom: 0 }}>
                  <button type="submit" className="btn-primary">Save District Policy &amp; Courier Charge</button>
                </div>
              </form>
            </section>

            <section className="admin-panel-card">
              <div className="admin-zone-toolbar">
                <h2>Division &amp; District Delivery Zone Policies ({filteredZones.length})</h2>
                <div className="category-pills" style={{ marginBottom: 12 }}>
                  <button
                    type="button"
                    className={`pill ${divisionFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setDivisionFilter('all')}
                  >
                    All Divisions ({zones.length})
                  </button>
                  {BD_DIVISIONS.map((div) => (
                    <button
                      key={div}
                      type="button"
                      className={`pill ${divisionFilter === div ? 'active' : ''}`}
                      onClick={() => setDivisionFilter(div)}
                    >
                      {div}
                    </button>
                  ))}
                </div>

                {divisionFilter !== 'all' && (
                  <div className="admin-bulk-bar">
                    <strong>{divisionFilter} Division Policy:</strong>
                    <button
                      type="button"
                      className="btn-mini btn-mini-save"
                      onClick={() => handleBulkDivisionUpdate({ isActive: true })}
                    >
                      Activate All {divisionFilter}
                    </button>
                    <button
                      type="button"
                      className="btn-mini btn-mini-warn"
                      onClick={() => handleBulkDivisionUpdate({ isActive: false })}
                    >
                      Inactivate All {divisionFilter}
                    </button>
                    <select
                      className="admin-inline-input"
                      value={bulkCourierId}
                      onChange={(e) => setBulkCourierId(e.target.value)}
                    >
                      {couriers.map((c) => (
                        <option key={c.COURIER_ID} value={c.COURIER_ID}>{c.NAME}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      className="admin-inline-input admin-inline-num"
                      value={bulkCharge}
                      onChange={(e) => setBulkCharge(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() =>
                        handleBulkDivisionUpdate({
                          courierId: bulkCourierId ? Number(bulkCourierId) : null,
                          deliveryChargeBdt: Number(bulkCharge || 0)
                        })
                      }
                    >
                      Apply Courier &amp; Charge to {divisionFilter}
                    </button>
                  </div>
                )}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Division</th>
                      <th>District</th>
                      <th>Post Code</th>
                      <th>Mapped Courier</th>
                      <th>Charge (BDT)</th>
                      <th>Delivery Zone Policy</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredZones.map((z) => {
                      const draft = zoneEdits[z.ZONE_ID] || {};
                      const active = z.IS_ACTIVE !== 0;
                      return (
                        <tr key={z.ZONE_ID} className={!active ? 'row-inactive' : ''}>
                          <td>{z.DIVISION}</td>
                          <td><strong>{z.DISTRICT}</strong></td>
                          <td>
                            <input
                              maxLength={4}
                              className="admin-inline-input admin-inline-num"
                              value={draft.postalCode ?? z.POSTAL_CODE}
                              onChange={(e) =>
                                setZoneEdits((prev) => ({
                                  ...prev,
                                  [z.ZONE_ID]: { ...prev[z.ZONE_ID], postalCode: e.target.value }
                                }))
                              }
                            />
                          </td>
                          <td>
                            <select
                              className="admin-inline-input"
                              value={draft.courierId !== undefined ? draft.courierId : (z.COURIER_ID || '')}
                              onChange={(e) =>
                                setZoneEdits((prev) => ({
                                  ...prev,
                                  [z.ZONE_ID]: { ...prev[z.ZONE_ID], courierId: e.target.value }
                                }))
                              }
                            >
                              <option value="">Unassigned</option>
                              {couriers.map((c) => (
                                <option key={c.COURIER_ID} value={c.COURIER_ID}>{c.NAME}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className="admin-inline-input admin-inline-num"
                              value={draft.deliveryChargeBdt !== undefined ? draft.deliveryChargeBdt : z.DELIVERY_CHARGE_BDT}
                              onChange={(e) =>
                                setZoneEdits((prev) => ({
                                  ...prev,
                                  [z.ZONE_ID]: { ...prev[z.ZONE_ID], deliveryChargeBdt: e.target.value }
                                }))
                              }
                            />
                          </td>
                          <td>
                            <span className={`status-pill ${active ? 'active' : 'inactive'}`}>
                              {active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="btn-mini btn-mini-save"
                                onClick={() => handleSaveZoneRow(z)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className={`btn-mini ${active ? 'btn-mini-warn' : 'btn-mini-save'}`}
                                onClick={() => handleToggleZoneActive(z)}
                              >
                                {active ? 'Inactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
