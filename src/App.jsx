import React, { useState, useEffect, useRef } from 'react';
import { insforge } from './insforge';
import LandingPage from './LandingPage';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [isDark, setIsDark] = useState(false);

  const setupRealtime = async () => {
    try {
      if (insforge.realtime.isConnected) return;
      console.log("Establishing global realtime connection...");
      await insforge.realtime.connect();
      await insforge.realtime.subscribe('chat:global');
      setIsConnected(true);
      console.log("✔ Global Realtime Active");

      // Set up global listener at App level
      insforge.realtime.on('new_message', (payload) => {
        console.log("📢 Global Realtime Received:", payload);
        // Dispatch to appropriate state via window event or global state if needed
        // But since we pass it down, let's keep it in ChatRoom for now but with better visibility
      });

    } catch (err) {
      console.error("✘ Global Realtime Failed:", err);
      // Retry after 5 seconds
      setTimeout(setupRealtime, 5000);
    }
  };

  const checkProfile = async (currentUser) => {
    if (!currentUser) return;
    setProfileLoading(true);
    try {
      const { data, error } = await insforge.database
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle();
      
      if (data?.full_name) {
        setHasProfile(true);
        setUser(prev => ({
          ...prev,
          profile: {
            ...prev?.profile,
            name: data.full_name,
            avatar: data.avatar_url,
            ...data
          }
        }));
      } else {
        setHasProfile(false);
      }
    } catch (err) {
      console.error("Profile check failed:", err);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    setupRealtime();
    return () => {
      insforge.realtime.disconnect();
    };
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    // Check active sessions and sets the user
    insforge.auth.getCurrentUser().then((response) => {
      const currentUser = response.data?.user || null;
      setUser(currentUser);
      if (currentUser) {
        checkProfile(currentUser);
      }
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  // ── Handle Get Started click from landing page ──────────────────
  const handleGetStarted = (mode) => {
    setShowLanding(false);
  };

  if (loading || profileLoading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8faff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          width: 44, height: 44,
          border: '4px solid #4f46e5',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          animation: 'spin 0.7s linear infinite'
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Show landing page when no session and user hasn't clicked Get Started
  if (showLanding && !user) {
    return <LandingPage onGetStarted={handleGetStarted} />;
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-primary-500/30">
      {!user ? (
        <AuthForm
          setUser={(u) => {
            setUser(u);
            if (u) checkProfile(u);
          }}
          onBack={() => setShowLanding(true)}
        />
      ) : !hasProfile ? (
        <ProfileSetup user={user} setUser={(u) => {
          setUser(u);
          setHasProfile(true);
        }} />
      ) : (
        <ChatRoom user={user} setUser={setUser} isDark={isDark} isConnected={isConnected} />
      )}
    </div>
  );
}

function DarkModeToggle({ isDark, setIsDark }) {
  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className="fixed top-6 right-6 z-50 p-3 rounded-2xl bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg border border-slate-200 dark:border-slate-700 shadow-xl hover:scale-110 active:scale-95 transition-all group"
      aria-label="Toggle Dark Mode"
    >
      {isDark ? (
        <svg className="w-5 h-5 text-yellow-500 fill-current" viewBox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707.707M12 5a7 7 0 100 14 7 7 0 000-14z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      ) : (
        <svg className="w-5 h-5 text-slate-700 fill-current" viewBox="0 0 24 24"><path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      )}
    </button>
  );
}

function AuthForm({ setUser, onBack }) {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState('auth'); // 'auth' or 'verify'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const { data, error } = await insforge.auth.signInWithPassword({ email, password });
        if (error) {
          if (error.message.includes('verification required')) {
            setStep('verify');
            setError('');
            return;
          }
          throw error;
        }
        insforge.auth.getCurrentUser().then((res) => setUser(res.data?.user));
      } else {
        const { data, error } = await insforge.auth.signUp({ email, password });
        if (error) throw error;
        setStep('verify');
        setError('Verification code sent to your email.');
      }
    } catch (err) {
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data, error } = await insforge.auth.verifyEmail({ email, otp });
      if (error) throw error;
      insforge.auth.getCurrentUser().then((res) => setUser(res.data?.user));
    } catch (err) {
      setError(err.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('Sending...');
    try {
      const { error } = await insforge.auth.resendVerificationEmail({ email });
      if (error) throw error;
      setError('A new code has been sent.');
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
    }
  };

  const handleOAuth = async (provider) => {
    setLoading(true);
    setError('');
    try {
      const { data, error } = await insforge.auth.signInWithOAuth({ 
        provider,
        redirectTo: window.location.origin 
      });
      if (error) throw error;
    } catch (err) {
      setError(err.message || `Failed to sign in with ${provider}`);
      setLoading(false);
    }
  };

  return (
    <div className="auth-bg flex min-h-screen items-center justify-center p-4 relative overflow-hidden">

      {/* Animated mesh orbs */}
      <div className="auth-orb auth-orb--1" />
      <div className="auth-orb auth-orb--2" />
      <div className="auth-orb auth-orb--3" />

      {/* Floating particles */}
      {[...Array(12)].map((_, i) => (
        <div key={i} className="auth-particle" style={{
          left: `${8 + (i * 8) % 88}%`,
          top:  `${10 + (i * 13) % 80}%`,
          animationDelay: `${i * 0.4}s`,
          animationDuration: `${3 + (i % 3)}s`,
          width:  `${4 + (i % 3) * 3}px`,
          height: `${4 + (i % 3) * 3}px`,
          opacity: 0.15 + (i % 4) * 0.07,
        }} />
      ))}

      {/* Grid overlay */}
      <div className="auth-grid" />

      {/* Card */}
      <div className="auth-card w-full max-w-md relative z-10">

        {/* Glow ring behind card */}
        <div className="auth-card-glow" />

        <div className="auth-card-inner p-10 rounded-[2.5rem] relative">

          {/* Back button */}
          <button onClick={onBack} className="auth-back-btn group mb-8">
            <span className="auth-back-btn__icon">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
            <span>Back to Home</span>
          </button>

          {/* Logo + brand */}
          <div className="mb-10 text-center">
            <div className="auth-logo-wrap mx-auto mb-6">
              {/* Orbiting rings */}
              <div className="auth-ring auth-ring--1" />
              <div className="auth-ring auth-ring--2" />
              <div className="auth-logo-icon">
                <svg width="28" height="28" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>

            <h1 className="auth-title">
              Nex<span className="auth-title--accent">Chat</span>
            </h1>
            <p className="auth-subtitle">
              {isLogin ? 'Welcome back — sign in to continue' : 'Create your account for free'}
            </p>

            {/* Tab switcher */}
            <div className="auth-tabs">
              <button
                type="button"
                className={`auth-tab ${isLogin ? 'auth-tab--active' : ''}`}
                onClick={() => { setIsLogin(true); setError(''); }}
              >Sign In</button>
              <button
                type="button"
                className={`auth-tab ${!isLogin ? 'auth-tab--active' : ''}`}
                onClick={() => { setIsLogin(false); setError(''); }}
              >Sign Up</button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="auth-error animate-message mb-6">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              {error}
            </div>
          )}

          {step === 'auth' ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div className="auth-field">
                <label className="auth-label">Email Address</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                    </svg>
                  </span>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div className="auth-field">
                <label className="auth-label">Password</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
                    </svg>
                  </span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input"
                    required
                  />
                </div>
              </div>

              {/* Submit */}
              <button type="submit" disabled={loading} className="auth-submit-btn">
                <span className="auth-submit-btn__shimmer" />
                <span className="auth-submit-btn__content">
                  {loading ? (
                    <><div className="auth-spinner" /> Authenticating...</>
                  ) : (
                    <>{isLogin ? 'Sign In' : 'Create Account'}
                      <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </>
                  )}
                </span>
              </button>

              {/* Divider + OAuth */}
              {isLogin && (
                <>
                  <div className="auth-divider">
                    <span>or continue with</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => handleOAuth('google')} disabled={loading} className="auth-oauth-btn">
                      <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                      Google
                    </button>
                    <button type="button" onClick={() => handleOAuth('github')} disabled={loading} className="auth-oauth-btn">
                      <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="currentColor" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>
                      GitHub
                    </button>
                  </div>
                </>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-6">
              <div className="auth-field">
                <label className="auth-label text-center block">Enter the 6-digit code sent to your email</label>
                <input
                  type="text"
                  placeholder="0  0  0  0  0  0"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="auth-otp-input"
                  required
                />
              </div>
              <button type="submit" disabled={loading} className="auth-submit-btn">
                <span className="auth-submit-btn__shimmer" />
                <span className="auth-submit-btn__content">
                  {loading ? <><div className="auth-spinner" /> Verifying...</> : 'Confirm Identity'}
                </span>
              </button>
              <div className="flex justify-between items-center">
                <button type="button" onClick={() => setStep('auth')} className="auth-link-btn">← Go back</button>
                <button type="button" onClick={handleResend} disabled={loading} className="auth-link-btn">Resend code</button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}

function ProfileSetup({ user, setUser }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError('');

    try {
      const { data, error: profileError } = await insforge.auth.setProfile({ name: name.trim() });
      if (profileError) throw profileError;

      const { error: dbError } = await insforge.database.from('profiles').upsert({
        id: user.id,
        full_name: name.trim(),
        email: user.email,
        avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=6366f1&color=fff&bold=true&rounded=true`
      });
      if (dbError) throw dbError;

      const { data: userData, error: userError } = await insforge.auth.getCurrentUser();
      if (userError) throw userError;
      setUser(userData.user);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to update user name.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6 bg-slate-50 dark:bg-slate-950 mesh-bg relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary-500/10 rounded-full blur-[140px] translate-x-1/2 -translate-y-1/2 animate-float"></div>
      
      <div className="w-full max-w-xl glass-card p-16 rounded-[4rem] relative z-10 text-center animate-message group">
        <div className="relative">
          <div className="w-32 h-32 bg-gradient-to-tr from-primary-500 to-indigo-600 rounded-[2.5rem] mx-auto mb-12 flex items-center justify-center text-white shadow-2xl shadow-primary-500/30 transform rotate-6 group-hover:rotate-0 transition-transform duration-700">
            <svg className="w-16 h-16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
          </div>

          <h2 className="text-5xl font-black mb-6 text-slate-900 dark:text-white tracking-tight">Personalize Space</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-14 text-lg font-bold uppercase tracking-widest opacity-80 leading-relaxed max-w-sm mx-auto">
            Choose your <span className="text-primary-500">Identity</span>
          </p>

          {error && (
            <div className="mb-10 p-5 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 animate-message">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-12">
            <div className="space-y-4 text-left">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 dark:text-slate-500 ml-4">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Alex Johnson"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800/40 border-2 border-transparent focus:border-primary-500/40 dark:focus:border-primary-500/40 focus:bg-white dark:focus:bg-slate-800 rounded-[2rem] px-10 py-6 text-xl transition-all outline-none font-black text-slate-900 dark:text-white placeholder:text-slate-200 dark:placeholder:text-slate-700"
                  required
                  autoFocus
                />
                <div className="absolute right-8 top-1/2 -translate-y-1/2 text-primary-500/40">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="w-full bg-gradient-to-r from-primary-500 to-indigo-600 hover:from-primary-600 hover:to-indigo-700 text-white font-black py-7 rounded-[2rem] transition-all active:scale-[0.97] disabled:opacity-40 shadow-2xl shadow-primary-500/40 text-[13px] uppercase tracking-[0.3em] group/btn flex items-center justify-center gap-4"
            >
              {loading ? (
                <div className="w-7 h-7 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  Start Chatting
                  <svg className="w-6 h-6 group-hover/btn:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function ChatRoom({ user, setUser, isDark, isConnected }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeTab, setActiveTab] = useState('Public');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [allProfiles, setAllProfiles] = useState([]);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  // ── Presence state ──────────────────────────────────────────────
  const [onlineUsers, setOnlineUsers] = useState(new Set()); // Set of emails
  const [lastSeen, setLastSeen]       = useState({});        // email -> ISO string
  const heartbeatRef  = useRef(null);
  const [presenceToast, setPresenceToast] = useState(null);  // { name, status }
  const toastTimerRef = useRef(null);

  const showToast = (name, status) => {
    clearTimeout(toastTimerRef.current);
    setPresenceToast({ name, status, id: Date.now() });
    toastTimerRef.current = setTimeout(() => setPresenceToast(null), 3500);
  };

  // Publish own presence
  const publishPresence = async (status) => {
    if (!insforge.realtime?.isConnected) return;
    try {
      await insforge.realtime.publish('chat:global', 'presence', {
        email:  user.email,
        name:   user.profile?.name || user.profile?.full_name || user.email.split('@')[0],
        status, // 'online' | 'offline'
        ts:     new Date().toISOString(),
      });
    } catch (_) {}
  };

  // Format last-seen time
  const getStatusLabel = (email) => {
    if (onlineUsers.has(email)) return { text: 'Online', online: true };
    const ts = lastSeen[email];
    if (!ts) return { text: 'Offline', online: false };
    const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (diff < 60)  return { text: 'Just now', online: false };
    if (diff < 3600) return { text: `${Math.floor(diff / 60)}m ago`, online: false };
    if (diff < 86400) return { text: `${Math.floor(diff / 3600)}h ago`, online: false };
    return { text: new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' }), online: false };
  };

  const fetchMessages = async () => {
    const { data, error } = await insforge.database
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
      
    if (data) setMessages(data.reverse());
    if (error) console.error("Error fetching messages:", error.message);
  };

  const fetchSuggestions = async () => {
    const { data } = await insforge.database
      .from('profiles')
      .select('*')
      .neq('id', user.id)
      .limit(5);
    if (data) setSuggestions(data);
  };

  const fetchAllProfiles = async () => {
    const { data } = await insforge.database
      .from('profiles')
      .select('*')
      .neq('id', user.id)
      .limit(50);
    if (data) setAllProfiles(data);
  };

  useEffect(() => {
    fetchMessages();
    fetchSuggestions();
    fetchAllProfiles();

    // ── Presence: mark self online + heartbeat ────────────────────
    const startPresence = async () => {
      // Mark current user online immediately and every 25 seconds
      await publishPresence('online');
      heartbeatRef.current = setInterval(() => publishPresence('online'), 25000);
    };
    startPresence();

    // ── Presence event listener ───────────────────────────────────
    const presenceHandler = (payload) => {
      if (!payload?.email || payload.email === user.email) return;
      const displayName = payload.name || payload.email.split('@')[0];
      if (payload.status === 'online') {
        setOnlineUsers(prev => {
          if (prev.has(payload.email)) return prev; // already tracked
          showToast(displayName, 'online');
          return new Set([...prev, payload.email]);
        });
        setLastSeen(prev => ({ ...prev, [payload.email]: payload.ts }));
      } else {
        setOnlineUsers(prev => {
          if (!prev.has(payload.email)) return prev;
          showToast(displayName, 'offline');
          const s = new Set(prev); s.delete(payload.email); return s;
        });
        setLastSeen(prev => ({ ...prev, [payload.email]: payload.ts }));
      }
    };
    const unsubPresence = insforge.realtime.on('presence', presenceHandler);

    const subscriptionHandler = (payload) => {
      if (!payload || !payload.content) return;
      setMessages(prev => {
        if (payload.id && prev.some(m => m.id === payload.id)) return prev;
        const pTime = new Date(payload.created_at).getTime();
        const isDuplicateMsg = prev.some(m => {
          const mTime = new Date(m.created_at).getTime();
          return m.content === payload.content &&
                 m.user_email === payload.user_email &&
                 Math.abs(mTime - pTime) < 3000;
        });
        if (isDuplicateMsg) return prev;
        return [...prev, payload];
      });
    };
    const unsub = insforge.realtime.on('new_message', subscriptionHandler);

    return () => {
      // Mark self offline on unmount
      publishPresence('offline');
      clearInterval(heartbeatRef.current);
      clearTimeout(toastTimerRef.current);
      if (typeof unsub === 'function') unsub();
      if (typeof unsubPresence === 'function') unsubPresence();
      insforge.realtime.off('new_message', subscriptionHandler);
      insforge.realtime.off('presence', presenceHandler);
    };
  }, []);

  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      const { data } = await insforge.database
        .from('profiles')
        .select('*')
        .ilike('full_name', `%${searchQuery}%`)
        .limit(10);
      if (data) setSearchResults(data);
    };

    const timer = setTimeout(searchUsers, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const isImage = file.type.startsWith('image/');
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `chat/${fileName}`;

      const { data, error } = await insforge.storage
        .from('attachments')
        .upload(filePath, file);

      if (error) throw error;

      // Send as a message
      await sendMessage({
        type: isImage ? 'image' : 'file',
        content: isImage ? 'Sent an image' : `Sent a file: ${file.name}`,
        file_url: data.url,
        file_name: file.name
      });

    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload: " + err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const sendMessage = async ({ content, type = 'text', file_url = null, file_name = null }) => {
    const messageData = {
      user_email: user.email,
      user_name: user.profile?.name || user.profile?.full_name || user.email.split('@')[0],
      user_avatar: user.profile?.avatar || user.profile?.avatar_url || '',
      content: content,
      type: type,
      file_url: file_url,
      file_name: file_name,
      created_at: new Date().toISOString()
    };

    try {
      // Optimistic update
      setMessages(prev => [...prev, messageData]);
      
      const { data, error } = await insforge.database.from('messages').insert([messageData]).select().single();
      if (error) throw error;
      
      if (data) {
        setMessages(prev => prev.map(m => (m.created_at === messageData.created_at && m.content === messageData.content) ? data : m));
      }

      if (insforge.realtime && insforge.realtime.isConnected) {
        await insforge.realtime.publish('chat:global', 'new_message', data || messageData);
      }
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || uploading) return;
    const content = newMessage.trim();
    setNewMessage('');
    await sendMessage({ content });
  };

  const handleSignOut = async () => {
    await insforge.auth.signOut();
    setUser(null);
  };

  return (
    <div className="flex h-screen bg-[#0b0b0b] text-[#efeff1] overflow-hidden">

      {/* ── Presence Toast ── */}
      {presenceToast && (
        <div key={presenceToast.id} className={`presence-toast ${presenceToast.status === 'online' ? 'presence-toast--online' : 'presence-toast--offline'}`}>
          <span className={`presence-toast__dot ${presenceToast.status === 'online' ? 'presence-dot--online' : ''}`} />
          <span className="presence-toast__name">{presenceToast.name}</span>
          <span className="presence-toast__label">
            {presenceToast.status === 'online' ? 'is now online' : 'went offline'}
          </span>
        </div>
      )}


      {/* LEFT SIDEBAR */}
      <aside className="w-72 bg-[#141416] border-r border-white/5 flex flex-col shrink-0 hidden lg:flex">
        {/* Header */}
        <div className="px-5 py-5 flex items-center justify-between border-b border-white/5">
          <div>
            <h1 className="text-base font-bold text-white">Dashboard</h1>
            <p className="text-xs text-[#94949e] mt-0.5">@{user.profile?.name?.toLowerCase().replace(/\s+/g,'') || user.email.split('@')[0]}</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center text-white text-sm font-bold">
            {user.profile?.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
          </div>
        </div>

        {/* Start New Chat Button */}
        <div className="px-4 py-4">
          <button onClick={() => setIsSearchModalOpen(true)} className="w-full bg-[#1e1e21] hover:bg-[#28282c] border border-white/10 active:scale-95 text-[#cfcfd4] rounded-xl py-3 flex items-center justify-center gap-2 text-sm font-medium transition-all">
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            Start New Chat
          </button>
        </div>

        {/* Contact list */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-2 pb-4 space-y-0.5">
          {messages.filter((m, i, self) =>
            i === self.findIndex(t => t.user_email === m.user_email && t.user_email !== user.email)
          ).length > 0 ? (
            messages.filter((m, i, self) =>
              i === self.findIndex(t => t.user_email === m.user_email && t.user_email !== user.email)
            ).slice(0,10).map((chat, i) => {
              const contactEmail = chat.user_email;
              const contactName  = chat.user_name || contactEmail.split('@')[0];
              const initials     = contactName.slice(0,2).toUpperCase();
              const colors       = ['bg-indigo-600','bg-purple-600','bg-pink-600','bg-amber-600','bg-teal-600'];
              const color        = colors[i % colors.length];
              const status       = getStatusLabel(contactEmail);
              return (
                <div key={i} className="flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-white/5 cursor-pointer group transition-colors">
                  <div className={`w-10 h-10 rounded-full ${color} shrink-0 flex items-center justify-center text-white text-xs font-bold relative`}>
                    {initials}
                    <span className={`presence-dot ${status.online ? 'presence-dot--online' : 'presence-dot--offline'}`} style={{ border: '2px solid #141416' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{contactName}</p>
                    <p className={`text-xs truncate font-medium ${
                      status.online ? 'text-green-500' : 'text-[#94949e]'
                    }`}>
                      {status.online ? '● Online' : `Last seen ${status.text}`}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-16 flex flex-col items-center gap-3 opacity-40 px-4 text-center">
              <svg className="w-10 h-10 text-[#94949e]" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              <p className="text-xs text-[#94949e] font-medium">No chats yet. Click 'Start New Chat'!</p>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CHAT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#0b0b0b]">
        {/* Chat Header */}
        <header className="px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white">
              {(() => {
                const others = messages
                  .filter(m => m.user_email !== user.email)
                  .map(m => m.user_name || m.user_email.split('@')[0]);
                const unique = [...new Set(others)];
                return unique.length > 0
                  ? unique.slice(0,2).join(' & ') + ' chat'
                  : 'Main Channel';
              })()}
            </h2>
            <div className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest ${isConnected ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400 animate-pulse'}`}>
              {isConnected ? '● Online' : '● Connecting'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="w-9 h-9 rounded-xl text-[#94949e] hover:bg-white/5 hover:text-white flex items-center justify-center transition-colors"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></button>
            <button onClick={handleSignOut} className="w-9 h-9 rounded-xl text-[#94949e] hover:bg-red-500/10 hover:text-red-400 flex items-center justify-center transition-colors">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-4 space-y-1">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-4 opacity-30">
              <svg className="w-14 h-14 text-[#94949e]" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
              <p className="text-sm font-semibold text-[#94949e]">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMe    = msg.user_email === user.email;
              const name    = msg.user_name || msg.user_email.split('@')[0];
              const initial = name[0].toUpperCase();
              const time    = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const senderStatus = !isMe ? getStatusLabel(msg.user_email) : null;
              return (
                <div key={msg.id || idx} className="flex items-start gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.03] group transition-colors animate-message">
                  <div className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-bold mt-0.5 relative ${isMe ? 'bg-indigo-600' : 'bg-[#2a2a2e]'}`}>
                    {initial}
                    {!isMe && (
                      <span className={`presence-dot ${senderStatus?.online ? 'presence-dot--online' : 'presence-dot--offline'}`} style={{ border: '2px solid #0b0b0b' }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className={`text-sm font-bold ${isMe ? 'text-indigo-400' : 'text-white'}`}>{name}</span>
                      <span className="text-[10px] text-[#94949e]">{time}</span>
                      {!isMe && (
                        <span className={`presence-status-badge ${
                          senderStatus?.online ? 'presence-status-badge--online' : 'presence-status-badge--offline'
                        }`}>
                          <span className={`presence-dot-tiny ${senderStatus?.online ? 'presence-dot-tiny--online' : ''}`} />
                          {senderStatus?.online ? 'online' : `offline · ${senderStatus?.text}`}
                        </span>
                      )}
                    </div>
                    {msg.type === 'image' && msg.file_url && (
                      <div className="mt-2 rounded-2xl overflow-hidden max-w-md">
                        <img src={msg.file_url} alt="img" className="w-full object-cover cursor-zoom-in hover:opacity-90 transition-opacity" onClick={() => window.open(msg.file_url, '_blank')} />
                      </div>
                    )}
                    {msg.type === 'file' && msg.file_url && (
                      <a href={msg.file_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors">
                        <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                        <span className="text-sm text-[#efeff1] font-medium">{msg.file_name || 'Download file'}</span>
                      </a>
                    )}
                    {msg.content && <p className="text-[15px] text-[#cfcfd4] leading-relaxed">{msg.content}</p>}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <footer className="px-6 py-4 border-t border-white/5 shrink-0">
          <form onSubmit={handleSendMessage}>
            <div className="flex items-center gap-3 bg-[#1e1e21] rounded-2xl px-4 py-3 border border-white/5 focus-within:border-indigo-500/30 transition-colors">
              <input
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 bg-transparent text-[15px] text-[#efeff1] placeholder:text-[#94949e] outline-none font-normal"
              />
              <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="text-[#94949e] hover:text-white transition-colors disabled:opacity-30 shrink-0">
                {uploading ? <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"/> : <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>}
              </button>
              <button type="submit" disabled={!newMessage.trim() || uploading} className="w-9 h-9 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none shrink-0">
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" className="rotate-45"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
              </button>
            </div>
          </form>
        </footer>
      </main>

      {/* RIGHT SIDEBAR */}
      <aside className="w-64 bg-[#141416] border-l border-white/5 hidden xl:flex flex-col overflow-y-auto custom-scrollbar shrink-0">
        {/* Action buttons */}
        <div className="flex items-center gap-2 px-5 py-5 border-b border-white/5">
          <button className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 flex items-center justify-center transition-colors"><svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg></button>
          <button className="w-9 h-9 rounded-xl bg-white/5 text-[#94949e] hover:bg-white/10 hover:text-white flex items-center justify-center transition-colors"><svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg></button>
          <button onClick={() => setIsSearchModalOpen(true)} className="w-9 h-9 rounded-xl bg-white/5 text-[#94949e] hover:bg-white/10 hover:text-white flex items-center justify-center transition-colors ml-auto"><svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></button>
        </div>

        {/* Members */}
        <div className="px-5 pt-5 pb-3">
          <p className="text-sm font-bold text-white mb-3">Members</p>
          <div className="space-y-1">
            {[{ name: user.profile?.name || user.email.split('@')[0], email: user.email, label: 'You', isMe: true },
              ...suggestions.slice(0,4).map(p => ({ name: p.full_name || p.email?.split('@')[0], email: p.email, label: '', isMe: false }))
            ].map((m, i) => {
              const memberStatus = m.isMe ? { online: true } : getStatusLabel(m.email);
              return (
                <div key={i} className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-white/5 cursor-pointer group transition-all duration-200">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 relative ${m.isMe ? 'bg-indigo-600' : 'bg-[#2a2a2e]'}`}>
                    {m.name?.[0]?.toUpperCase()}
                    <span className={`presence-dot ${memberStatus.online ? 'presence-dot--online' : 'presence-dot--offline'}`} style={{ border: '2px solid #141416' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[#cfcfd4] group-hover:text-white transition-colors truncate font-semibold">{m.name}</p>
                    <p className={`text-[10px] font-semibold mt-0.5 flex items-center gap-1 ${
                      memberStatus.online ? 'text-green-500' : 'text-[#4a4a52]'
                    }`}>
                      <span className={`presence-dot-tiny ${memberStatus.online ? 'presence-dot-tiny--online' : ''}`} />
                      {memberStatus.online ? 'Active now' : `Last seen ${getStatusLabel(m.email).text}`}
                    </p>
                  </div>
                  {m.label && <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 uppercase tracking-wider">{m.label}</span>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-white/5 mx-5 my-3"></div>

        {/* Files section */}
        <div className="px-5 pb-5">
          <p className="text-sm font-bold text-white mb-3">Files</p>
          <div className="space-y-2">
            <div className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-white/5 cursor-pointer group transition-colors">
              <svg className="w-5 h-5 text-[#94949e] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/></svg>
              <span className="text-sm text-[#94949e] group-hover:text-white transition-colors flex-1">{messages.filter(m=>m.type==='image').length} photos</span>
            </div>
            <div className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-white/5 cursor-pointer group transition-colors">
              <svg className="w-5 h-5 text-[#94949e] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
              <span className="text-sm text-[#94949e] group-hover:text-white transition-colors flex-1">{messages.filter(m=>m.type==='file').length} files</span>
            </div>
          </div>
          {/* Recent images grid */}
          {messages.filter(m=>m.type==='image'&&m.file_url).length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 mt-3">
              {messages.filter(m=>m.type==='image'&&m.file_url).slice(-4).map((m,i)=>(
                <img key={i} src={m.file_url} alt="" className="w-full h-20 object-cover rounded-xl cursor-pointer hover:opacity-80 transition-opacity" onClick={()=>window.open(m.file_url,'_blank')}/>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Search User Modal - Premium Discovery */}
      {isSearchModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-10">
          <div 
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl animate-message"
            onClick={() => setIsSearchModalOpen(false)}
          ></div>
          
          <div className="w-full max-w-3xl glass-card rounded-[4rem] overflow-hidden flex flex-col relative z-20 animate-message shadow-[0_0_100px_rgba(99,102,241,0.2)] border-2 border-white/10 dark:border-slate-800/20">
            <div className="p-12 pb-0 flex items-center justify-between">
              <div>
                <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-2 tracking-tighter">Discover Hub</h2>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-primary-500/10 text-primary-500 text-[9px] font-black uppercase tracking-widest rounded-full">Global Network</span>
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">Finding new connections...</p>
                </div>
              </div>
              <button 
                onClick={() => setIsSearchModalOpen(false)}
                className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-red-500 flex items-center justify-center transition-all shadow-xl active:scale-95 group/close"
              >
                <svg width="28" height="28" className="group-hover/close:rotate-90 transition-transform duration-500" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            
            <div className="p-12">
              <div className="relative group mb-14">
                <input 
                  type="text" 
                  placeholder="Enthusiastically searching for..." 
                  className="w-full bg-slate-100/50 dark:bg-slate-950/40 border-4 border-transparent focus:border-primary-500/30 dark:focus:border-primary-500/10 focus:bg-white dark:focus:bg-slate-900 rounded-3xl px-12 py-8 text-2xl transition-all outline-none text-slate-900 dark:text-white font-black placeholder:text-slate-200 dark:placeholder:text-slate-800 shadow-2xl"
                  autoFocus
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <div className="absolute right-10 top-1/2 -translate-y-1/2 text-primary-500/20 group-focus-within:text-primary-500 transition-colors">
                   <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </div>
              </div>
              
              <div className="max-h-[500px] overflow-y-auto custom-scrollbar pr-6 space-y-5">
                {(searchQuery ? searchResults : allProfiles).map((p) => (
                  <div 
                    key={p.id} 
                    className="flex items-center gap-8 p-8 rounded-[3.5rem] bg-white dark:bg-slate-800/20 hover:bg-slate-50 dark:hover:bg-slate-900 border-2 border-slate-100/50 dark:border-slate-800/10 hover:border-primary-500/20 cursor-pointer group/item transition-all duration-700 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary-500/10"
                    onClick={() => {
                      setIsSearchModalOpen(false);
                      setSearchQuery('');
                    }}
                  >
                    <div className="relative shrink-0">
                      <div className="w-20 h-20 rounded-[2.5rem] bg-gradient-to-tr from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 overflow-hidden shadow-2xl">
                        <img src={p.avatar_url || 'https://ui-avatars.com/api/?name=U'} className="w-full h-full object-cover grayscale group-hover/item:grayscale-0 transition-all duration-1000 transform group-hover/item:scale-110" alt={p.full_name} />
                      </div>
                      <div className="absolute -bottom-2 -right-2 w-7 h-7 bg-emerald-500 border-[6px] border-white dark:border-slate-800 rounded-full shadow-lg shadow-emerald-500/40 group-hover/item:scale-110 transition-transform"></div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-3 mb-1">
                        <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 truncate group-hover/item:text-primary-500 transition-colors tracking-tighter leading-none">{p.full_name || p.email.split('@')[0]}</h3>
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest px-2 py-0.5 bg-emerald-500/10 rounded-full">New Peer</span>
                      </div>
                      <p className="text-xs font-bold text-slate-400 dark:text-slate-600 truncate tracking-tight">{p.email}</p>
                    </div>
                    <button className="w-16 h-16 rounded-[2rem] bg-primary-500/5 text-primary-500 flex items-center justify-center group-hover/item:bg-primary-500 group-hover/item:text-white transition-all shadow-xl group-hover/item:rotate-12 transform active:scale-90">
                       <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M12 19l7-7-7-7M5 12h14"></path></svg>
                    </button>
                  </div>
                ))}
                {(searchQuery ? searchResults : allProfiles).length === 0 && (
                  <div className="text-center py-24 opacity-20 flex flex-col items-center gap-6">
                     <div className="w-24 h-24 rounded-[3rem] bg-slate-100 dark:bg-slate-800 flex items-center justify-center border-4 border-dashed border-slate-300 dark:border-slate-700 animate-pulse">
                        <svg className="w-12 h-12" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                     </div>
                     <p className="text-xl font-black uppercase tracking-[0.5em] text-center">No explorers found</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
