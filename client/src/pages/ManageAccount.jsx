import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import { User, Lock, Link2, Trash2, AlertTriangle } from 'lucide-react';
import SplitText from '../components/reactbits/SplitText';
import SpecularButton from '../components/reactbits/SpecularButton';
import BorderGlow from '../components/reactbits/BorderGlow';
import AnimatedList from '../components/reactbits/AnimatedList';

function ManageAccount() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [nameMsg, setNameMsg] = useState('');

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdError, setPwdError] = useState('');

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePwd, setDeletePwd] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleUpdateName = async (e) => {
    e.preventDefault();
    setNameMsg('');
    try {
      const { data } = await API.patch('/account/name', { name });
      setUser(data);
      setNameMsg('Name updated successfully.');
    } catch (err) {
      setNameMsg(err.response?.data?.message || 'Failed to update name.');
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdError('');
    if (newPwd !== confirmPwd) return setPwdError('New passwords do not match.');
    try {
      await API.patch('/account/password', { currentPassword: currentPwd, newPassword: newPwd });
      setPwdMsg('Password updated successfully.');
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
    } catch (err) {
      setPwdError(err.response?.data?.message || 'Failed to update password.');
    }
  };

  const handleDelete = async () => {
    if (!deletePwd) return setDeleteError('Please enter your password to confirm.');
    setDeleting(true);
    setDeleteError('');
    try {
      await API.delete('/account', { data: { password: deletePwd } });
      await logout();
      navigate('/');
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Incorrect password.');
    } finally {
      setDeleting(false);
    }
  };

  const sectionTitle = {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontWeight: 600,
    fontSize: '1rem',
    color: 'var(--text-primary)',
    marginBottom: '1rem',
  };

  return (
    <div className="page" style={{ maxWidth: '680px' }}>
      <SplitText text="Account Settings" tag="h1" className="page-title" trigger="load" splitType="words" duration={0.4} delay={18} from={{ opacity: 0.15, y: 12 }} textAlign="left" mask />

      <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
        <section className="form-section" style={{ borderTop: 'none', padding: '1.35rem', marginBottom: 0 }}>
          <div style={sectionTitle}><User size={17} /> Account Details</div>
          <form onSubmit={handleUpdateName}>
            <div className="form-group">
              <label htmlFor="account-name">Display Name</label>
              <input
                id="account-name"
                className="form-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="account-email">Email</label>
              <input
                id="account-email"
                className="form-input"
                type="email"
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.55, cursor: 'not-allowed' }}
              />
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                Email updates require verification and are currently read-only.
              </p>
            </div>
            {nameMsg && <p className={nameMsg.includes('success') ? 'success-msg' : 'error-msg'}>{nameMsg}</p>}
            <SpecularButton type="submit" size="sm">Save Name</SpecularButton>
          </form>
        </section>
      </BorderGlow>

      <div style={{ marginTop: '1.25rem' }}>
        <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
          <section className="form-section" style={{ borderTop: 'none', padding: '1.35rem', marginBottom: 0 }}>
            <div style={sectionTitle}><Lock size={17} /> Change Password</div>
            {user?.githubId && !user?.password ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                Your account authenticates through GitHub OAuth and does not use a local password.
              </p>
            ) : (
              <form onSubmit={handleUpdatePassword}>
                <div className="form-group">
                  <label htmlFor="current-pwd">Current Password</label>
                  <input id="current-pwd" className="form-input" type="password" value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label htmlFor="new-pwd">New Password</label>
                  <input id="new-pwd" className="form-input" type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required minLength={8} />
                </div>
                <div className="form-group">
                  <label htmlFor="confirm-pwd">Confirm New Password</label>
                  <input id="confirm-pwd" className="form-input" type="password" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} required minLength={8} />
                </div>
                {pwdError && <p className="error-msg">{pwdError}</p>}
                {pwdMsg && <p className="success-msg">{pwdMsg}</p>}
                <SpecularButton type="submit" size="sm">Update Password</SpecularButton>
              </form>
            )}
          </section>
        </BorderGlow>
      </div>

      <section className="form-section" style={{ marginTop: '1.5rem' }}>
        <div style={sectionTitle}><Link2 size={17} /> Connected Platforms</div>
        <AnimatedList
          items={[
            { id: 'github', label: 'GitHub', value: user?.githubUsername, path: '/profile' },
            { id: 'cf', label: 'Codeforces', value: user?.codeforcesHandle, path: '/profile' },
            { id: 'lc', label: 'LeetCode', value: user?.leetcodeUsername, path: '/profile' },
            { id: 'so', label: 'Stack Overflow', value: user?.stackoverflowId ? `#${user.stackoverflowId}` : null, path: '/profile' },
            { id: 'waka', label: 'WakaTime', value: user?.wakatimeConfiguredAt ? 'Configured' : null, path: '/profile' },
          ]}
          animation="slide"
          theme="dark"
          width="100%"
          maxHeight={340}
          frame
          showGradients={false}
          accentColor="#3b82f6"
          onItemSelect={(item) => item?.path && navigate(item.path)}
          renderItem={({ label, value, path }) => (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', fontSize: '0.88rem' }}>
              <div>
                <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{label}</span>
                <span style={{ color: 'var(--text-muted)', marginLeft: '0.75rem' }}>
                  {value || 'Not configured'}
                </span>
              </div>
              <Link to={path} onClick={(e) => e.stopPropagation()} style={{ color: 'var(--accent-hover)', fontSize: '0.82rem', fontWeight: 500 }}>
                Configure
              </Link>
            </div>
          )}
        />
      </section>

      <BorderGlow borderRadius={10} glowColor="0 72 51" colors={['#ef4444', '#f87171', '#27272a']} glowIntensity={0.3} fillOpacity={0.08}>
        <section className="form-section" style={{ borderTop: 'none', padding: '1.35rem', marginBottom: 0 }}>
          <div style={{ ...sectionTitle, color: 'var(--error)' }}><Trash2 size={17} /> Delete Account</div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '1rem' }}>
            Permanently remove your account, connected credentials, and historical snapshots. This action cannot be undone.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)' }}
            onClick={() => setShowDeleteModal(true)}
          >
            Delete Account
          </button>
        </section>
      </BorderGlow>

      {showDeleteModal && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.72)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '1rem',
        }}>
          <BorderGlow borderRadius={10} glowColor="0 72 51" colors={['#ef4444', '#f87171', '#27272a']} glowIntensity={0.45} fillOpacity={0.1} style={{ maxWidth: '440px', width: '100%' }}>
          <div style={{
            background: 'transparent',
            padding: '1.75rem',
            width: '100%',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem', color: 'var(--error)' }}>
              <AlertTriangle size={20} />
              <h3 style={{ margin: 0, fontWeight: 600 }}>Delete Account Permanently</h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '0.85rem' }}>
              Confirming this action will permanently erase:
            </p>
            <ul style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem', paddingLeft: '1.25rem', lineHeight: 1.75 }}>
              <li>Your account and stored credentials</li>
              <li>All synced platform telemetry</li>
              <li>Your entire daily snapshot history</li>
            </ul>
            <div className="form-group">
              <label htmlFor="delete-confirm-pwd">Enter your password to confirm</label>
              <input
                id="delete-confirm-pwd"
                className="form-input"
                type="password"
                placeholder="Password"
                value={deletePwd}
                onChange={(e) => setDeletePwd(e.target.value)}
                autoFocus
              />
            </div>
            {deleteError && <p className="error-msg">{deleteError}</p>}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn"
                style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.4)', flex: 1 }}
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { setShowDeleteModal(false); setDeletePwd(''); setDeleteError(''); }}
                style={{ flex: 1 }}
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

export default ManageAccount;
