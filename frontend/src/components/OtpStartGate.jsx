import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export default function OtpStartGate({ session, regions, onRegionChange, onVerified, onToast }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [channelStatus, setChannelStatus] = useState({ emailVerified: false, phoneVerified: false });
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!challenge || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [challenge, secondsLeft]);

  const isBd = (session?.countryCode || 'BD') === 'BD';

  function formatCountdown(secs) {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  async function handleRequestOtp(e) {
    if (e) e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          countryCode: session?.countryCode || 'BD'
        })
      });
      setChallenge(res);
      setChannelStatus(res.channelStatus || { emailVerified: false, phoneVerified: false });
      setEmailOtp('');
      setPhoneOtp('');
      setSecondsLeft(res.expiresInSeconds || 600);
      onToast(res.message || 'Verification OTPs dispatched to email and phone.');
    } catch (err) {
      onToast(err.message, true);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    if (!challenge) return;
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          challengeId: challenge.challengeId,
          emailOtp: channelStatus.emailVerified ? '' : emailOtp.trim(),
          phoneOtp: channelStatus.phoneVerified ? '' : phoneOtp.trim()
        })
      });
      if (res.channelStatus) {
        setChannelStatus(res.channelStatus);
      }
      if (res.verificationComplete) {
        onToast("Email & Phone verified! Welcome to SHAMMII'S ARCHIVE.");
        await onVerified(res);
      } else {
        onToast(res.message || 'Please complete verification for both channels.');
      }
    } catch (err) {
      if (err.data?.channelStatus) {
        setChannelStatus(err.data.channelStatus);
      }
      onToast(err.message, true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="otp-gate-page">
      <div className="otp-gate-shell">
        <div className="otp-gate-brand-panel">
          <div className="otp-brand-row">
            <span className="brand-emblem" aria-hidden="true">❖</span>
            <div>
              <div className="brand-title" style={{ color: '#faf6ee' }}>SHAMMII&apos;S ARCHIVE</div>
              <div className="brand-subtitle" style={{ color: '#d6cbb8' }}>Living Heritage of Bengal</div>
            </div>
          </div>

          <div className="otp-hero-copy">
            <span className="otp-kicker">VERIFIED ENTRY · EMAIL + PHONE OTP</span>
            <h1>
              Timeless Crafts of Bengal, <em>Verified from the Start.</em>
            </h1>
            <p>
              Verify both your <strong>Email Address</strong> and <strong>Phone Number</strong> with
              one-time passcodes (OTPs) before entering the SHAMMII&apos;S ARCHIVE storefront.
            </p>
          </div>

          <div className="otp-trust-list">
            <div>✓ Dual-channel OTP verification (Email + Mobile)</div>
            <div>✓ Worldwide heritage showcase open across all regions</div>
            <div>✓ Bangladesh (BD) cart &amp; BDT checkout protection</div>
          </div>

          <div className="otp-region-box">
            <label htmlFor="otpRegionSelect">Visitor / Delivery Region</label>
            <select
              id="otpRegionSelect"
              className="region-select"
              value={session?.countryCode || 'BD'}
              onChange={(e) => onRegionChange(e.target.value)}
            >
              {regions.map((r) => (
                <option key={r.code} value={r.code}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="otp-gate-form-panel">
          <div className="gate-badge">
            {challenge ? 'STEP 2 OF 2 · VERIFY BOTH OTPS' : 'STEP 1 OF 2 · EMAIL & PHONE DETAILS'}
          </div>
          <h2>
            {challenge ? 'Enter Email & Phone OTPs' : 'Start with Verified Contact'}
          </h2>
          <p className="otp-form-sub">
            {challenge
              ? `We dispatched 6-digit OTP codes to ${challenge.maskedEmail} and ${challenge.maskedPhone}.`
              : isBd
              ? 'Enter your name, email, and Bangladesh mobile number (e.g. 017XXXXXXXX) to receive verification OTPs.'
              : 'Enter your name, email, and phone number to receive verification OTPs for worldwide showcase access.'}
          </p>

          {!challenge ? (
            <form onSubmit={handleRequestOtp}>
              <div className="form-field">
                <label htmlFor="otpFullName">Full Name</label>
                <input
                  id="otpFullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={2}
                  placeholder="e.g. Farhana Rahman"
                />
              </div>
              <div className="form-field">
                <label htmlFor="otpEmail">Email Address</label>
                <input
                  id="otpEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@example.com"
                />
              </div>
              <div className="form-field">
                <label htmlFor="otpPhone">
                  {isBd ? 'Bangladesh Phone No.' : 'Phone No. (BD or International)'}
                </label>
                <input
                  id="otpPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  placeholder={isBd ? '017XXXXXXXX or +88017XXXXXXXX' : '+14155550199 or 017XXXXXXXX'}
                />
              </div>

              <div className="otp-actions-stack">
                <button type="submit" className="btn-primary" disabled={submitting} style={{ width: '100%' }}>
                  {submitting ? 'Sending OTPs…' : 'Send Email & Phone OTP'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setFullName('Farhana Rahman');
                    setEmail('farhana@dhakaheritage.bd');
                    setPhone('01711223344');
                  }}
                >
                  Fill Demo Customer Details
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <div className="otp-status-row">
                <span className={`otp-channel-pill ${channelStatus.emailVerified ? 'verified' : ''}`}>
                  Email: {channelStatus.emailVerified ? '✓ Verified' : 'Pending OTP'}
                </span>
                <span className={`otp-channel-pill ${channelStatus.phoneVerified ? 'verified' : ''}`}>
                  Phone: {channelStatus.phoneVerified ? '✓ Verified' : 'Pending OTP'}
                </span>
                <span className="otp-timer-pill">
                  Expires in {formatCountdown(secondsLeft)}
                </span>
              </div>

              {challenge.devOtpPreview && (
                <div className="otp-dev-preview">
                  <div>
                    <strong>Local Dev OTP Dispatch:</strong>{' '}
                    Email OTP <code>{challenge.devOtpPreview.emailOtp}</code> · Phone OTP{' '}
                    <code>{challenge.devOtpPreview.phoneOtp}</code>
                  </div>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setEmailOtp(challenge.devOtpPreview.emailOtp);
                      setPhoneOtp(challenge.devOtpPreview.phoneOtp);
                    }}
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="emailOtpInput">Email OTP (6 digits)</label>
                  <input
                    id="emailOtpInput"
                    inputMode="numeric"
                    maxLength={6}
                    value={emailOtp}
                    disabled={channelStatus.emailVerified}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required={!channelStatus.emailVerified}
                    placeholder={channelStatus.emailVerified ? 'Verified' : '123456'}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="phoneOtpInput">Phone No. OTP (6 digits)</label>
                  <input
                    id="phoneOtpInput"
                    inputMode="numeric"
                    maxLength={6}
                    value={phoneOtp}
                    disabled={channelStatus.phoneVerified}
                    onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required={!channelStatus.phoneVerified}
                    placeholder={channelStatus.phoneVerified ? 'Verified' : '654321'}
                  />
                </div>
              </div>

              <div className="otp-actions-stack">
                <button type="submit" className="btn-primary" disabled={submitting} style={{ width: '100%' }}>
                  {submitting ? 'Verifying OTPs…' : 'Verify Email & Phone OTPs'}
                </button>
                <div className="otp-secondary-links">
                  <button type="button" className="btn-outline" disabled={submitting} onClick={() => handleRequestOtp()}>
                    Resend OTPs
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    disabled={submitting}
                    onClick={() => {
                      setChallenge(null);
                      setEmailOtp('');
                      setPhoneOtp('');
                      setChannelStatus({ emailVerified: false, phoneVerified: false });
                    }}
                  >
                    Change Email / Phone
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
