import React, { useEffect, useState } from 'react';
import { apiFetch, formatBdt } from '../api/client';
import {
  BD_DISTRICTS_BY_DIVISION,
  BD_DIVISIONS,
  BD_POSTAL_CODE_BY_DISTRICT
} from '../data/bdLocations';

const DIVISIONS = BD_DIVISIONS;

const PAYMENTS = [
  { code: 'BKASH', label: 'bKash' },
  { code: 'NAGAD', label: 'Nagad' },
  { code: 'ROCKET', label: 'Rocket' },
  { code: 'BD_CARD', label: 'BD Card (SSL)' },
  { code: 'COD', label: 'Cash on Delivery' }
];

export default function CheckoutModal({ open, cart, session, onClose, onOrderComplete, onToast }) {
  const [form, setForm] = useState({
    recipientName: '',
    phone: '',
    division: 'Dhaka',
    district: 'Dhaka',
    postalCode: '1212',
    streetAddress: '',
    payerPhone: '01711223344',
    notes: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('BKASH');
  const [zones, setZones] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setReceipt(null);
      return;
    }
    Promise.all([
      apiFetch('/api/addresses').catch(() => ({ addresses: [] })),
      apiFetch('/api/delivery-zones').catch(() => ({ zones: [] }))
    ])
      .then(([addrRes, zoneRes]) => {
        const zoneList = zoneRes.zones || [];
        setZones(zoneList);
        const def = (addrRes.addresses || [])[0];
        setForm((prev) => {
          const nextDivision = def?.DIVISION && BD_DISTRICTS_BY_DIVISION[def.DIVISION] ? def.DIVISION : prev.division;
          const divDistricts = BD_DISTRICTS_BY_DIVISION[nextDivision] || ['Dhaka'];
          const nextDistrict = def?.DISTRICT && divDistricts.includes(def.DISTRICT)
            ? def.DISTRICT
            : divDistricts.includes(prev.district)
            ? prev.district
            : divDistricts[0];
          const matchedZone = zoneList.find((z) => z.DIVISION === nextDivision && z.DISTRICT === nextDistrict);
          return {
            ...prev,
            recipientName: def?.RECIPIENT_NAME || session?.user?.FULL_NAME || prev.recipientName,
            phone: def?.PHONE || session?.user?.PHONE || prev.phone,
            division: nextDivision,
            district: nextDistrict,
            postalCode: def?.POSTAL_CODE || matchedZone?.POSTAL_CODE || BD_POSTAL_CODE_BY_DISTRICT[nextDistrict] || prev.postalCode,
            streetAddress: def?.STREET_ADDRESS || prev.streetAddress,
            payerPhone: def?.PHONE || session?.user?.PHONE || prev.payerPhone
          };
        });
      })
      .catch(() => {});
  }, [open, session]);

  if (!open) return null;

  const zoneLookup = (div, dist) =>
    zones.find((z) => z.DIVISION === div && z.DISTRICT === dist) || null;
  const selectedZone = zoneLookup(form.division, form.district);
  const zoneInactive = selectedZone ? selectedZone.IS_ACTIVE === 0 : false;
  const subtotal = Number(cart?.subtotalBdt || 0);
  const freeThreshold = selectedZone?.FREE_OVER_BDT ?? 15000;
  const baseZoneCharge = selectedZone
    ? Number(selectedZone.DELIVERY_CHARGE_BDT || 0)
    : (form.division === 'Dhaka' && form.district === 'Dhaka' ? 80 : 150);
  const shipping = freeThreshold && subtotal >= freeThreshold ? 0 : baseZoneCharge;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await apiFetch('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          deliveryCountryCode: 'BD',
          paymentMethod,
          payerPhone: form.payerPhone,
          notes: form.notes,
          address: {
            countryCode: 'BD',
            recipientName: form.recipientName,
            phone: form.phone,
            division: form.division,
            district: form.district,
            postalCode: form.postalCode,
            streetAddress: form.streetAddress
          }
        })
      });
      setReceipt(result);
      onOrderComplete(result.order.ORDER_NUMBER);
    } catch (err) {
      onToast(err.message, true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-label="Bangladesh Checkout">
        <button type="button" className="icon-close modal-close" onClick={onClose}>
          &times;
        </button>

        {receipt ? (
          <div className="receipt-box">
            <div className="gate-badge" style={{ background: 'rgba(27,101,74,0.12)', color: 'var(--emerald)' }}>
              ORDER CONFIRMED · BANGLADESH DELIVERY
            </div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '6px 0 8px' }}>
              Dhonnobad! Order {receipt.order.ORDER_NUMBER}
            </h2>
            <p style={{ margin: '0 0 14px' }}>
              Your handcrafted heritage pieces have been reserved and persisted to Oracle 12c via Spring Boot REST API.
            </p>
            <div className="detail-meta-list" style={{ background: '#fff' }}>
              <div><strong>Order Number:</strong> {receipt.order.ORDER_NUMBER}</div>
              <div><strong>Delivery Country:</strong> Bangladesh ({receipt.order.DELIVERY_COUNTRY_CODE})</div>
              <div><strong>Payment Gateway:</strong> {receipt.transaction.GATEWAY_PROVIDER} ({receipt.transaction.PAYMENT_METHOD})</div>
              <div><strong>Gateway Reference:</strong> <code>{receipt.transaction.GATEWAY_REF}</code></div>
              <div><strong>Payment Status:</strong> {receipt.transaction.PAYMENT_STATUS}</div>
              <div><strong>Total Amount:</strong> {formatBdt(receipt.order.TOTAL_BDT)}</div>
            </div>
            <button type="button" className="btn-primary" onClick={onClose}>
              Return to Archive
            </button>
          </div>
        ) : (
          <>
            <div className="gate-badge">BANGLADESH (BD) EXCLUSIVE CHECKOUT · BDT (৳)</div>
            <h2 style={{ fontFamily: 'var(--font-serif)', margin: '4px 0 6px', fontSize: '1.9rem' }}>
              Complete Your Heritage Order
            </h2>
            <p style={{ margin: '0 0 18px', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              Persists verified records into <code>USER_ADDRESSES</code>, <code>ORDERS</code>, <code>ORDER_ITEMS</code>, and{' '}
              <code>PAYMENT_TRANSACTIONS</code> in Oracle 12c with <code>COUNTRY_CODE = &apos;BD&apos;</code>.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field">
                  <label>Recipient Full Name</label>
                  <input
                    required
                    value={form.recipientName}
                    onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                    placeholder="e.g. Farhana Rahman"
                  />
                </div>
                <div className="form-field">
                  <label>Bangladesh Mobile Number</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="017XXXXXXXX"
                  />
                </div>
                <div className="form-field">
                  <label>Delivery Country (Locked)</label>
                  <input value="Bangladesh (BD) — Only Permitted Country" disabled />
                </div>
                <div className="form-field">
                  <label>Bangladesh Division</label>
                  <select
                    required
                    value={form.division}
                    onChange={(e) => {
                      const nextDiv = e.target.value;
                      const nextDistricts = BD_DISTRICTS_BY_DIVISION[nextDiv] || [];
                      const nextDistrict = nextDistricts.includes(form.district)
                        ? form.district
                        : (nextDistricts[0] || '');
                      const z = zoneLookup(nextDiv, nextDistrict);
                      setForm({
                        ...form,
                        division: nextDiv,
                        district: nextDistrict,
                        postalCode: z?.POSTAL_CODE || BD_POSTAL_CODE_BY_DISTRICT[nextDistrict] || form.postalCode
                      });
                    }}
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>District ({form.division} Division)</label>
                  <select
                    required
                    value={form.district}
                    onChange={(e) => {
                      const nextDistrict = e.target.value;
                      const z = zoneLookup(form.division, nextDistrict);
                      setForm({
                        ...form,
                        district: nextDistrict,
                        postalCode: z?.POSTAL_CODE || BD_POSTAL_CODE_BY_DISTRICT[nextDistrict] || form.postalCode
                      });
                    }}
                  >
                    {(BD_DISTRICTS_BY_DIVISION[form.division] || []).map((dist) => {
                      const z = zoneLookup(form.division, dist);
                      const paused = z && z.IS_ACTIVE === 0;
                      return (
                        <option key={dist} value={dist}>
                          {dist}{paused ? ' (Delivery Inactive)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="form-field">
                  <label>Postal Code (4 Digits)</label>
                  <input
                    required
                    pattern="\d{4}"
                    maxLength={4}
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    placeholder="1212"
                  />
                </div>
                <div className="form-field full">
                  <label>Street Address / House / Road</label>
                  <input
                    required
                    value={form.streetAddress}
                    onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                    placeholder="House, Road, Block / Area"
                  />
                </div>
              </div>

              <div style={{ margin: '8px 0', fontSize: '0.86rem', fontWeight: 700 }}>
                Select Bangladesh Payment Method
              </div>
              <div className="payment-options">
                {PAYMENTS.map((p) => (
                  <div
                    key={p.code}
                    className={`pay-option ${paymentMethod === p.code ? 'selected' : ''}`}
                    onClick={() => setPaymentMethod(p.code)}
                  >
                    {p.label}
                  </div>
                ))}
              </div>

              {['BKASH', 'NAGAD', 'ROCKET'].includes(paymentMethod) && (
                <div className="form-field">
                  <label>bKash / Nagad / Rocket Wallet Number</label>
                  <input
                    value={form.payerPhone}
                    onChange={(e) => setForm({ ...form, payerPhone: e.target.value })}
                    placeholder="017XXXXXXXX"
                  />
                </div>
              )}

              <div className="form-field">
                <label>Gift Note / Craft Care Request (Optional)</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Include artisan provenance card…"
                />
              </div>

              <div
                style={{
                  background: 'var(--bg)',
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  marginBottom: 16
                }}
              >
                <div className="summary-line">
                  <span>Items Subtotal ({cart.itemCount})</span>
                  <strong>{formatBdt(subtotal)}</strong>
                </div>
                <div className="summary-line">
                  <span>
                    Courier ({selectedZone?.COURIER_NAME || 'Bangladesh Courier'} · {form.district})
                  </span>
                  <strong>{zoneInactive ? 'Inactive Zone' : shipping === 0 ? 'Free' : formatBdt(shipping)}</strong>
                </div>
                {zoneInactive && (
                  <div style={{ color: 'var(--terracotta-dark)', fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>
                    Delivery to {form.district}, {form.division} is currently inactive in Admin Zone Policy. Please choose an active district.
                  </div>
                )}
                <div className="summary-line summary-total">
                  <span>Total Payable (BDT)</span>
                  <strong>{formatBdt(subtotal + shipping)}</strong>
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={submitting || zoneInactive}>
                {zoneInactive ? 'Selected Delivery Zone Inactive' : submitting ? 'Processing BD Checkout…' : 'Confirm Order & Pay in BDT'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
