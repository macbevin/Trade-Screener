import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Shield,
  LogOut,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Users,
  Globe,
  Smartphone,
  Monitor,
  Trash2,
} from 'lucide-react';
import { SiteLanguageCode, getLanguageOption, t } from '../../i18n/translations';
import {
  AuthUser,
  UserDevice,
  loginWithEmail,
  registerWithEmail,
  startGoogleOAuth,
  logoutSession,
  fetchUserDevices,
  revokeUserDevice,
  logoutOtherDevices,
  fetchAdminUsers,
  updateAdminUser,
} from '../../services/authClient';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  onAuthSuccess: (user: AuthUser, cloudSettings: any) => void;
  onLogout: () => void;
  onForceCloudSync: () => Promise<void>;
  onPullFromCloud?: () => Promise<void>;
  syncedDrawingsCount?: number;
  lastSyncedAt: number | null;
  siteLanguage?: SiteLanguageCode;
  onOpenLanguageModal?: () => void;
  accountName?: string;
  onUpdateAccountName?: (name: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  onAuthSuccess,
  onLogout,
  onForceCloudSync,
  onPullFromCloud,
  syncedDrawingsCount = 0,
  lastSyncedAt,
  siteLanguage = 'en',
  onOpenLanguageModal,
  accountName = '',
  onUpdateAccountName,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [accountNameDraft, setAccountNameDraft] = useState(accountName);
  const [accountNameSaved, setAccountNameSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAccountNameDraft(accountName);
      setAccountNameSaved(false);
    }
  }, [isOpen, accountName]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Device management state
  const [showDevices, setShowDevices] = useState(false);
  const [devices, setDevices] = useState<UserDevice[]>([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  // Admin panel state
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AuthUser[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);

  const loadDevices = () => {
    setDevicesLoading(true);
    fetchUserDevices()
      .then((list) => setDevices(list))
      .catch((err) => setError(err?.message || 'Failed to load devices'))
      .finally(() => setDevicesLoading(false));
  };

  useEffect(() => {
    if (isOpen && user && showDevices) {
      loadDevices();
    }
  }, [isOpen, user?.id, showDevices]);

  useEffect(() => {
    if (isOpen && user?.role === 'admin' && showAdmin) {
      setAdminLoading(true);
      fetchAdminUsers()
        .then((res) => setAdminUsers(res.users))
        .catch((err) => setError(err.message))
        .finally(() => setAdminLoading(false));
    }
  }, [isOpen, user?.role, showAdmin]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await loginWithEmail(email, password)
          : await registerWithEmail(email, password, name);
      onAuthSuccess(res.user, res.settings);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setError(null);
    try {
      await onForceCloudSync();
    } catch (err: any) {
      setError(err?.message || 'Cloud sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleRole = async (u: AuthUser) => {
    try {
      const nextRole = u.role === 'admin' ? 'subscriber' : 'admin';
      const res = await updateAdminUser(u.id, { role: nextRole });
      setAdminUsers((prev) => prev.map((x) => (x.id === u.id ? res.user : x)));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleActive = async (u: AuthUser) => {
    try {
      const res = await updateAdminUser(u.id, { isActive: !u.isActive });
      setAdminUsers((prev) => prev.map((x) => (x.id === u.id ? res.user : x)));
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="tv-modal-backdrop" style={{ zIndex: 180 }} onClick={onClose}>
      <div
        className="tv-modal"
        style={{ width: showAdmin ? 'min(640px, 95vw)' : 'min(440px, 95vw)', maxHeight: '90dvh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {user ? <Cloud size={16} color="var(--tv-accent)" /> : <User size={16} color="var(--tv-accent)" />}
            <span>
              {user
                ? showAdmin
                  ? t(siteLanguage, 'adminPanel')
                  : t(siteLanguage, 'accountAndSync')
                : mode === 'login'
                ? t(siteLanguage, 'signIn')
                : t(siteLanguage, 'createAccount')}
            </span>
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 6,
                backgroundColor: 'rgba(242, 54, 69, 0.14)',
                border: '1px solid rgba(242, 54, 69, 0.35)',
                color: '#ff6b78',
                fontSize: 12,
              }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {user ? (
            <>
              {/* Signed-in Profile Card */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: 'var(--tv-bg-primary)',
                  border: '1px solid var(--tv-border)',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} style={{ width: 38, height: 38, borderRadius: '50%' }} />
                  ) : (
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        backgroundColor: 'var(--tv-accent)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: 15,
                        flexShrink: 0,
                      }}
                    >
                      {(user.name || user.email).slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {user.name || user.email}
                      </span>
                      {user.role === 'admin' && (
                        <span
                          style={{
                            fontSize: 10,
                            padding: '1px 6px',
                            borderRadius: 10,
                            backgroundColor: 'rgba(41, 98, 255, 0.22)',
                            color: '#6ea8fe',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <Shield size={10} /> Admin
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--tv-text-secondary)' }}>
                      {user.email} · Linked: {user.providers.join(', ')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cloud Sync Status */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 8,
                  backgroundColor: 'var(--tv-bg-primary)',
                  border: '1px solid var(--tv-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <CheckCircle2 size={15} color="#089981" />
                  <span>
                    {lastSyncedAt
                      ? `Synced at ${new Date(lastSyncedAt).toLocaleTimeString()} · ${syncedDrawingsCount} drawing(s)`
                      : `Cloud auto-sync · ${syncedDrawingsCount} drawing(s)`}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {onPullFromCloud && (
                    <button
                      className="tv-btn"
                      onClick={async () => {
                        setSyncing(true);
                        setError(null);
                        try {
                          await onPullFromCloud();
                        } catch (err: any) {
                          setError(err?.message || 'Cloud pull failed');
                        } finally {
                          setSyncing(false);
                        }
                      }}
                      disabled={syncing}
                      style={{ padding: '4px 9px', fontSize: 11.5 }}
                    >
                      {syncing ? '...' : 'Pull'}
                    </button>
                  )}
                  <button
                    className="tv-btn"
                    onClick={handleSyncNow}
                    disabled={syncing}
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                  >
                    {syncing ? '...' : t(siteLanguage, 'syncNow')}
                  </button>
                </div>
              </div>

              {/* Manage Signed-in Devices */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  className="tv-btn"
                  onClick={() => setShowDevices((p) => !p)}
                  style={{
                    justifyContent: 'center',
                    gap: 6,
                    padding: '8px 12px',
                    backgroundColor: showDevices ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                    color: showDevices ? '#fff' : 'var(--tv-text-primary)',
                  }}
                >
                  <Smartphone size={15} />
                  <span>{showDevices ? t(siteLanguage, 'hideDevices') : t(siteLanguage, 'manageDevices')}</span>
                </button>

                {showDevices && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: 10,
                      borderRadius: 8,
                      border: '1px solid var(--tv-border)',
                      backgroundColor: 'var(--tv-bg-primary)',
                      maxHeight: 220,
                      overflowY: 'auto',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--tv-text-secondary)' }}>
                        {t(siteLanguage, 'signedInDevices')} ({devices.length})
                      </span>
                      {devices.length > 1 && (
                        <button
                          className="tv-btn"
                          onClick={async () => {
                            try {
                              await logoutOtherDevices();
                              loadDevices();
                            } catch (err: any) {
                              setError(err?.message || 'Failed to sign out other devices');
                            }
                          }}
                          style={{ padding: '2px 8px', fontSize: 11, color: '#ff6b78' }}
                        >
                          {t(siteLanguage, 'signOutOthers')}
                        </button>
                      )}
                    </div>

                    {devicesLoading ? (
                      <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', padding: 8 }}>
                        Loading devices...
                      </div>
                    ) : devices.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', padding: 8 }}>
                        No active devices found.
                      </div>
                    ) : (
                      devices.map((d) => {
                        const isMobile = /Mobile|Android|iPhone|iPad|Tablet/i.test(d.deviceType || d.deviceName);
                        return (
                          <div
                            key={d.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              padding: '7px 9px',
                              borderRadius: 6,
                              backgroundColor: 'var(--tv-bg-secondary)',
                              border: d.isCurrent ? '1px solid rgba(41, 98, 255, 0.4)' : '1px solid var(--tv-border)',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              {isMobile ? <Smartphone size={15} color="#2962ff" /> : <Monitor size={15} color="#2962ff" />}
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <span>{d.deviceName}</span>
                                  {d.deviceType && (
                                    <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, background: 'rgba(41, 98, 255, 0.16)', color: '#6ea8fe', fontWeight: 600 }}>
                                      {d.deviceType}
                                    </span>
                                  )}
                                  {d.isCurrent && (
                                    <span style={{ fontSize: 9.5, padding: '1px 5px', borderRadius: 4, background: 'rgba(8, 153, 129, 0.18)', color: '#089981', fontWeight: 700 }}>
                                      {t(siteLanguage, 'currentDevice')}
                                    </span>
                                  )}
                                </div>
                                <div style={{ fontSize: 10.5, color: 'var(--tv-text-secondary)' }}>
                                  {d.deviceModel ? `${d.deviceModel} · ` : ''}
                                  {t(siteLanguage, 'lastActive')}: {new Date(d.lastActiveAt).toLocaleString()}
                                </div>
                              </div>
                            </div>
                            {!d.isCurrent && (
                              <button
                                className="tv-btn"
                                title="Sign out this device"
                                onClick={async () => {
                                  try {
                                    await revokeUserDevice(d.id);
                                    setDevices((prev) => prev.filter((x) => x.id !== d.id));
                                  } catch (err: any) {
                                    setError(err?.message || 'Failed to remove device');
                                  }
                                }}
                                style={{ padding: '4px 7px', fontSize: 11, color: '#ff6b78' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Admin Subscriber List */}
              {user.role === 'admin' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    className="tv-btn"
                    onClick={() => setShowAdmin((p) => !p)}
                    style={{
                      justifyContent: 'center',
                      gap: 6,
                      padding: '8px 12px',
                      backgroundColor: showAdmin ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                      color: showAdmin ? '#fff' : 'var(--tv-text-primary)',
                    }}
                  >
                    <Users size={15} />
                    <span>{showAdmin ? 'Hide Admin Subscribers' : 'Open Admin Subscriber Panel'}</span>
                  </button>

                  {showAdmin && (
                    <div
                      style={{
                        border: '1px solid var(--tv-border)',
                        borderRadius: 8,
                        padding: 8,
                        backgroundColor: 'var(--tv-bg-primary)',
                        maxHeight: 260,
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      {adminLoading ? (
                        <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', padding: 8 }}>
                          Loading subscribers...
                        </div>
                      ) : (
                        adminUsers.map((u) => (
                          <div
                            key={u.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              padding: '6px 8px',
                              borderRadius: 6,
                              backgroundColor: 'var(--tv-bg-secondary)',
                              fontSize: 12,
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600 }}>{u.email}</div>
                              <div style={{ fontSize: 10.5, color: 'var(--tv-text-secondary)' }}>
                                {u.role.toUpperCase()} · {u.providers.join('+')} · {u.isActive ? 'Active' : 'Disabled'}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                              <button
                                className="tv-btn"
                                onClick={() => handleToggleRole(u)}
                                style={{ padding: '3px 8px', fontSize: 10.5 }}
                              >
                                {u.role === 'admin' ? 'Make Sub' : 'Make Admin'}
                              </button>
                              <button
                                className="tv-btn"
                                onClick={() => handleToggleActive(u)}
                                style={{
                                  padding: '3px 8px',
                                  fontSize: 10.5,
                                  color: u.isActive ? '#f23645' : '#089981',
                                }}
                              >
                                {u.isActive ? 'Disable' : 'Enable'}
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              <button
                className="tv-btn"
                onClick={async () => {
                  await logoutSession();
                  onLogout();
                  onClose();
                }}
                style={{
                  justifyContent: 'center',
                  gap: 6,
                  padding: '8px 12px',
                  color: '#f23645',
                  border: '1px solid rgba(242, 54, 69, 0.3)',
                }}
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              {/* Google OAuth Button */}
              <button
                type="button"
                onClick={startGoogleOAuth}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 8,
                  border: '1px solid var(--tv-border)',
                  backgroundColor: '#ffffff',
                  color: '#111827',
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>Continue with Google (OAuth)</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--tv-text-secondary)', fontSize: 11 }}>
                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--tv-border)' }} />
                <span>OR EMAIL</span>
                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--tv-border)' }} />
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(null); }}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 6,
                    border: '1px solid var(--tv-border)',
                    backgroundColor: mode === 'login' ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                    color: mode === 'login' ? '#fff' : 'var(--tv-text-secondary)',
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  {t(siteLanguage, 'signIn')}
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(null); }}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 6,
                    border: '1px solid var(--tv-border)',
                    backgroundColor: mode === 'register' ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                    color: mode === 'register' ? '#fff' : 'var(--tv-text-secondary)',
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  {t(siteLanguage, 'createAccount')}
                </button>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mode === 'register' && (
                  <div style={{ position: 'relative' }}>
                    <User size={15} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--tv-text-secondary)' }} />
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="tv-input"
                      style={{ width: '100%', paddingLeft: 34, height: 36 }}
                    />
                  </div>
                )}
                <div style={{ position: 'relative' }}>
                  <Mail size={15} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--tv-text-secondary)' }} />
                  <input
                    type="email"
                    required
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="tv-input"
                    style={{ width: '100%', paddingLeft: 34, height: 36 }}
                  />
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--tv-text-secondary)' }} />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="tv-input"
                    style={{ width: '100%', paddingLeft: 34, height: 36 }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="tv-btn"
                  style={{
                    justifyContent: 'center',
                    padding: '10px 14px',
                    backgroundColor: 'var(--tv-accent)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 13,
                    borderRadius: 8,
                  }}
                >
                  {loading ? 'Please wait...' : mode === 'login' ? 'Sign In with Email' : 'Create Subscriber Account'}
                </button>
              </form>
            </>
          )}

          {onUpdateAccountName && (
            <div
              style={{
                marginTop: 8,
                paddingTop: 12,
                borderTop: '1px solid var(--tv-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, color: 'var(--tv-text-secondary)' }}>
                <span>Account Name (used in chart screenshots)</span>
                {accountNameSaved && <span style={{ color: '#089981', fontSize: 11 }}>Saved</span>}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="tv-input"
                  value={accountNameDraft}
                  onChange={(e) => {
                    setAccountNameDraft(e.target.value);
                    setAccountNameSaved(false);
                  }}
                  placeholder="Enter account name (e.g. macbevin)"
                  maxLength={40}
                  style={{ flex: 1, height: 32, fontSize: 12.5 }}
                />
                <button
                  type="button"
                  className="tv-btn tv-btn-primary"
                  onClick={() => {
                    onUpdateAccountName(accountNameDraft.trim());
                    setAccountNameSaved(true);
                  }}
                  style={{ height: 32, padding: '0 12px', fontSize: 12, fontWeight: 600 }}
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {onOpenLanguageModal && (
            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid var(--tv-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--tv-text-secondary)' }}>
                <Globe size={15} />
                <span>{t(siteLanguage, 'language')}</span>
              </div>
              <button
                type="button"
                className="tv-btn"
                onClick={() => {
                  onClose();
                  onOpenLanguageModal();
                }}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--tv-border)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {getLanguageOption(siteLanguage).nativeName} ({getLanguageOption(siteLanguage).shortCode})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
