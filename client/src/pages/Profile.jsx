import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { Check, CheckCircle, Circle } from 'lucide-react';
import SquishSwitch from '../components/reactbits/SquishSwitch';
import KeyReveal from '../components/reactbits/KeyReveal';
import SpecularButton from '../components/reactbits/SpecularButton';
import LatticeLoader from '../components/reactbits/LatticeLoader';
import SplitText from '../components/reactbits/SplitText';
import BorderGlow from '../components/reactbits/BorderGlow';
import Counter from '../components/reactbits/Counter';

const CONNECT_ERRORS = {
  session_missing: 'GitHub connection session expired. Please click Connect via OAuth again.',
  oauth_unconfigured: 'GitHub OAuth is not configured on the server.',
  oauth_failed: 'GitHub connection failed. Please try again.',
};

function SetupProgress({ user, formData }) {
  const steps = [
    { label: 'GitHub', done: !!(formData.githubUsername || user?.githubUsername) },
    { label: 'Codeforces', done: !!(formData.codeforcesHandle || user?.codeforcesHandle) },
    { label: 'LeetCode', done: !!(formData.leetcodeUsername || user?.leetcodeUsername) },
    { label: 'WakaTime', done: !!user?.wakatimeConfiguredAt },
    { label: 'Public URL', done: !!(formData.username || user?.username) },
  ];
  const done = steps.filter(s => s.done).length;
  const total = steps.length;
  const pct = Math.round((done / total) * 100);
  return (
    <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Integration setup</span>
        <span style={{ fontSize: '0.82rem', color: pct === 100 ? 'var(--success)' : 'var(--text-muted)', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
          <Counter value={done} fontSize={13} fontWeight={600} color={pct === 100 ? '#22c55e' : '#a1a1aa'} />/{total} connected
        </span>
      </div>
      <div style={{ height: '4px', background: 'var(--border)', borderRadius: '2px', marginBottom: '0.75rem' }}>
        <div style={{ width: `${pct}%`, height: '100%', borderRadius: '2px', background: pct === 100 ? 'var(--success)' : 'var(--accent)', transition: 'width 0.3s ease' }} />
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        {steps.map(s => (
          <span key={s.label} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 500, color: s.done ? 'var(--success)' : 'var(--text-muted)' }}>
            {s.done ? <CheckCircle size={12} /> : <Circle size={12} />}{s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Profile() {
  const { user, updateProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const initialErr = CONNECT_ERRORS[searchParams.get('error')] || '';
  const [formData, setFormData] = useState({
    name: user?.name || '',
    username: user?.username || '',
    isPublicProfile: user?.isPublicProfile || false,
    githubUsername: user?.githubUsername || '',
    codeforcesHandle: user?.codeforcesHandle || '',
    leetcodeUsername: user?.leetcodeUsername || '',
    wakatimeApiKey: undefined,
    stackoverflowId: user?.stackoverflowId || '',
    npmPackages: user?.npmPackages ? user.npmPackages.join(', ') : '',
    pypiPackages: user?.pypiPackages ? user.pypiPackages.join(', ') : '',
  });
  const [status, setStatus] = useState(initialErr ? { type: 'error', message: initialErr } : { type: '', message: '' });
  const [saving, setSaving] = useState(false);

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyToken, setVerifyToken] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', message: '' });

    const payload = { ...formData };
    if (payload.wakatimeApiKey === undefined) {
      delete payload.wakatimeApiKey;
    }

    const parseList = (str) => str.split(',').map(s => s.trim()).filter(Boolean);
    payload.npmPackages = parseList(formData.npmPackages);
    payload.pypiPackages = parseList(formData.pypiPackages);

    const npmRegex = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
    if (payload.npmPackages.some(pkg => !npmRegex.test(pkg))) {
      setStatus({ type: 'error', message: 'One or more npm packages have an invalid format.' });
      setSaving(false);
      return;
    }

    const pypiRegex = /^([A-Z0-9]|[A-Z0-9][A-Z0-9._-]*[A-Z0-9])$/i;
    if (payload.pypiPackages.some(pkg => !pypiRegex.test(pkg))) {
      setStatus({ type: 'error', message: 'One or more PyPI packages have an invalid format.' });
      setSaving(false);
      return;
    }

    if (payload.npmPackages.length > 10 || payload.pypiPackages.length > 10) {
      setStatus({ type: 'error', message: 'You can track a maximum of 10 packages per platform.' });
      setSaving(false);
      return;
    }

    try {
      await updateProfile(payload);
      setStatus({ type: 'success', message: 'Profile saved. Run Sync Now on the dashboard to fetch updated data.' });
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.message || 'Update failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleInitiateVerify = async () => {
    try {
      setVerifying(true);
      setVerifyMessage('');
      const { data } = await API.get('/cp/codeforces/verify/init');
      setVerifyToken(data.token);
      setVerifyModalOpen(true);
    } catch (err) {
      setStatus({ type: 'error', message: err.response?.data?.message || 'Failed to initiate verification' });
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckVerify = async () => {
    try {
      setVerifying(true);
      setVerifyMessage('');
      const { data } = await API.post('/cp/codeforces/verify/check');
      setVerifyMessage(data.message);
      if (data.verified) {
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch (err) {
      setVerifyMessage(err.response?.data?.message || 'Verification failed. Try again.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="page profile-page">
      <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} style={{ width: '100%', maxWidth: '600px' }}>
        <div className="profile-card" style={{ border: 'none', background: 'transparent' }}>
        <SplitText
          text="Profile Settings"
          tag="h2"
          trigger="load"
          splitType="words"
          duration={0.4}
          delay={18}
          from={{ opacity: 0.15, y: 12 }}
          textAlign="left"
          mask
        />
        <p className="profile-subtitle">Configure your public profile and connected developer handles.</p>

        <SetupProgress user={user} formData={formData} />

        {status.message && (
          <p className={status.type === 'success' ? 'success-msg' : 'error-msg'}>
            {status.message}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-section" style={{ borderTop: 'none', paddingTop: 0 }}>
            <h3>Personal Info</h3>
            <div className="form-group">
              <label htmlFor="name">Display Name</label>
              <input
                id="name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-section">
            <h3>Public Profile</h3>
            <div className="form-group">
              <label htmlFor="username">Username (for public URL)</label>
              <input
                id="username"
                type="text"
                name="username"
                placeholder="Lowercase letters, numbers, or underscores"
                value={formData.username}
                onChange={handleChange}
                pattern="[a-z0-9_]{3,20}"
                title="3-20 lowercase letters, numbers, or underscores"
              />
              {formData.username && (
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  Public URL: <strong>{window.location.origin}/u/{formData.username}</strong>
                </p>
              )}
            </div>
            <div className="form-group">
              <SquishSwitch
                id="isPublicProfile"
                checked={formData.isPublicProfile}
                onChange={(next) => setFormData({ ...formData, isPublicProfile: next })}
                disabled={!formData.username}
                label="Make my profile public"
                width={50}
                height={26}
                radius={13}
                trackColor="#1c1c22"
                trackOnColor="#3b82f6"
              />
            </div>
            {!formData.username && formData.isPublicProfile === false && (
              <p style={{ fontSize: '0.76rem', color: 'var(--warning)' }}>Set a username above to enable a public profile URL.</p>
            )}
          </div>

          <div className="form-section">
            <h3>Connected Accounts</h3>
            <div className="form-group">
              <label htmlFor="githubUsername" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>GitHub Username</span>
                {user?.isGithubVerified ? (
                  <span style={{ color: 'var(--success)', fontSize: '0.8rem', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Check size={13} /> Verified via OAuth
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await API.post('/auth/github/connect/init');
                      window.location.href = '/api/auth/github/connect';
                    }}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-hover)', fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer', padding: 0 }}
                  >
                    Connect via OAuth
                  </button>
                )}
              </label>
              <input
                id="githubUsername"
                type="text"
                name="githubUsername"
                placeholder="GitHub username"
                value={formData.githubUsername}
                onChange={handleChange}
                disabled={user?.isGithubVerified}
                style={user?.isGithubVerified ? { opacity: 0.65 } : {}}
              />
            </div>

            <div className="form-group">
              <label htmlFor="codeforcesHandle" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Codeforces Handle</span>
                {user?.isCodeforcesVerified ? (
                  <span style={{ color: 'var(--success)', fontSize: '0.8rem', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Check size={13} /> Verified
                  </span>
                ) : user?.codeforcesHandle && (
                  <button
                    type="button"
                    onClick={handleInitiateVerify}
                    disabled={verifying}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-hover)', fontSize: '0.8rem', cursor: 'pointer', padding: 0, fontWeight: 500 }}
                  >
                    Verify handle
                  </button>
                )}
              </label>
              <input
                id="codeforcesHandle"
                type="text"
                name="codeforcesHandle"
                placeholder="Codeforces handle"
                value={formData.codeforcesHandle}
                onChange={handleChange}
                disabled={user?.isCodeforcesVerified}
                style={user?.isCodeforcesVerified ? { opacity: 0.65 } : {}}
              />
              {!user?.isCodeforcesVerified && user?.codeforcesHandle && (
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                  Save your handle first, then verify ownership to confirm your account.
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="leetcodeUsername">LeetCode Username</label>
              <input
                id="leetcodeUsername"
                type="text"
                name="leetcodeUsername"
                placeholder="LeetCode username"
                value={formData.leetcodeUsername}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="wakatimeApiKey" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>WakaTime API Key</span>
                <a href="https://wakatime.com/settings/account" target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem', fontWeight: 500 }}>
                  Find API key
                </a>
              </label>
              <input
                id="wakatimeApiKey"
                type="password"
                name="wakatimeApiKey"
                placeholder={user?.wakatimeConfiguredAt ? 'Key stored. Enter a new key to replace it.' : 'Paste your WakaTime API key'}
                autoComplete="new-password"
                value={formData.wakatimeApiKey === undefined ? '' : formData.wakatimeApiKey}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="stackoverflowId">Stack Overflow User ID</label>
              <input
                id="stackoverflowId"
                type="text"
                name="stackoverflowId"
                placeholder="Numeric ID from your profile URL"
                value={formData.stackoverflowId}
                onChange={handleChange}
              />
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                Example: stackoverflow.com/users/<strong>12345678</strong>/username
              </p>
            </div>

            <div className="form-group">
              <label htmlFor="npmPackages">npm Packages</label>
              <input
                id="npmPackages"
                type="text"
                name="npmPackages"
                placeholder="Comma-separated package names"
                value={formData.npmPackages}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="pypiPackages">PyPI Packages</label>
              <input
                id="pypiPackages"
                type="text"
                name="pypiPackages"
                placeholder="Comma-separated package names"
                value={formData.pypiPackages}
                onChange={handleChange}
              />
            </div>
          </div>

          <SpecularButton
            type="submit"
            size="md"
            disabled={saving}
            style={{ width: '100%' }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </SpecularButton>
        </form>
      </div>
      </BorderGlow>

      {verifyModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <BorderGlow borderRadius={10} glowIntensity={0.45} fillOpacity={0.1} style={{ maxWidth: '440px', width: '100%' }}>
          <div style={{ background: 'transparent', padding: '1.75rem', width: '100%' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', color: 'var(--text-primary)' }}>Verify Codeforces Account</h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.55, marginBottom: '1.25rem', fontSize: '0.9rem' }}>
              To confirm ownership of <strong>{user?.codeforcesHandle}</strong>, temporarily set your Codeforces First Name or Last Name to the token below:
            </p>
            <div style={{ marginBottom: '1.25rem' }}>
              <KeyReveal
                value={verifyToken}
                label="Verification Token"
                mode="click"
                copyable
                prefix={4}
                suffix={4}
                width="100%"
                radius={10}
                background="#09090b"
                color="#fafafa"
                accent="#60a5fa"
              />
            </div>
            {verifyMessage && (
              <p className={verifyMessage.includes('success') ? 'success-msg' : 'error-msg'}>
                {verifyMessage}
              </p>
            )}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {verifying ? (
                <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
                  <LatticeLoader label="Verifying token" status="working" pattern="orbit" grid={3} />
                </div>
              ) : (
                <SpecularButton
                  type="button"
                  size="sm"
                  style={{ flex: 1 }}
                  onClick={handleCheckVerify}
                >
                  Check Verification
                </SpecularButton>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => setVerifyModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
          </BorderGlow>
        </div>
      )}
    </div>
  );
}

export default Profile;
