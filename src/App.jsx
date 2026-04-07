import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

        <div className="auth-card-inner p-6 sm:p-10 rounded-[2rem] sm:rounded-[2.5rem] relative">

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
            <p className="auth-subtitle text-sm sm:text-base">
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
            <form onSubmit={handleVerify} className="space-y-8 animate-message">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-500/30">
                  <svg className="w-8 h-8 text-indigo-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
                  </svg>
                </div>
                <h3 className="text-xl font-black text-white mb-2">Check your email</h3>
                <p className="text-sm font-medium text-slate-400 max-w-[260px] mx-auto">
                  We've sent a 6-digit verification code to
                  <br />
                  <span className="text-white bg-white/10 px-2 py-0.5 rounded-md mt-1 inline-block">{email}</span>
                </p>
              </div>

              <div className="auth-field">
                <input
                  type="text"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="auth-otp-input tracking-[1em] text-center"
                  maxLength={6}
                  required
                />
              </div>

              <button type="submit" disabled={loading || otp.length < 6} className="auth-submit-btn py-4 text-lg">
                <span className="auth-submit-btn__shimmer" />
                <span className="auth-submit-btn__content">
                  {loading ? <><div className="auth-spinner" /> Verifying...</> : 'Verify & Continue'}
                </span>
              </button>

              <div className="flex justify-between items-center mt-6 pt-6 border-t border-white/10">
                <button type="button" onClick={() => setStep('auth')} className="auth-link-btn flex items-center gap-2">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Change email
                </button>
                <button type="button" onClick={handleResend} disabled={loading} className="auth-link-btn flex items-center gap-2 text-indigo-400 hover:text-indigo-300">
                  <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                  Resend code
                </button>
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
    <div className="flex min-h-screen items-center justify-center p-6 bg-[#0b0b0b] mesh-bg relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[140px] translate-x-1/2 -translate-y-1/2 animate-float"></div>
      
      <div className="w-full max-w-xl bg-[#141416] p-8 sm:p-16 rounded-[2.5rem] sm:rounded-[4rem] relative z-10 text-center animate-message group border border-white/5 shadow-2xl">
        <div className="relative">
          <div className="w-32 h-32 bg-indigo-600 rounded-[2.5rem] mx-auto mb-12 flex items-center justify-center text-white shadow-2xl shadow-indigo-500/20 transform rotate-6 group-hover:rotate-0 transition-transform duration-700">
            <svg className="w-16 h-16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black mb-4 sm:mb-6 text-white tracking-tight">Personalize Space</h2>
          <p className="text-[#94949e] mb-14 text-lg font-bold uppercase tracking-widest opacity-80 leading-relaxed max-w-sm mx-auto">
            Choose your <span className="text-indigo-400">Identity</span>
          </p>

          {error && (
            <div className="mb-10 p-5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 animate-message">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-12">
            <div className="space-y-4 text-left">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-[#94949e] ml-4">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Alex Johnson"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#1e1e21] border-2 border-transparent focus:border-indigo-500/40 rounded-[2rem] px-10 py-6 text-xl transition-all outline-none font-black text-white placeholder:text-[#94949e] shadow-sm"
                  required
                  autoFocus
                />
                <div className="absolute right-8 top-1/2 -translate-y-1/2 text-indigo-500/40">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-7 rounded-[2rem] transition-all active:scale-[0.97] disabled:opacity-40 shadow-2xl shadow-indigo-500/20 text-[13px] uppercase tracking-[0.3em] group/btn flex items-center justify-center gap-4"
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

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

function ChatRoom({ user, setUser, isDark, isConnected }) {
  const isMobile = useIsMobile();
  const [selectedUser, setSelectedUser] = useState(null);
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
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
    <div className="flex h-screen bg-slate-50 text-slate-800 overflow-hidden animate-fade-in">

      {/* ── Presence Toast ── */}
      {presenceToast && (
        <div key={presenceToast.id} className={`presence-toast shadow-lg shadow-slate-200/50 border border-slate-200 bg-white/90 backdrop-blur-md text-slate-900 ${presenceToast.status === 'online' ? 'presence-toast--online' : 'presence-toast--offline'}`}>
          <span className={`presence-toast__dot ${presenceToast.status === 'online' ? 'presence-dot--online bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-400'}`} />
          <span className="presence-toast__name font-bold">{presenceToast.name}</span>
          <span className="presence-toast__label text-slate-500">
            {presenceToast.status === 'online' ? 'is now online' : 'went offline'}
          </span>
        </div>
      )}

      {/* ── Sidebars with AnimatePresence ── */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[65] lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside 
        initial={false}
        animate={{ 
          x: isMobile ? (isSidebarOpen ? 0 : -400) : 0,
        }}
        transition={{ type: 'spring', damping: 28, stiffness: 200 }}
        className={`fixed inset-y-0 left-0 w-[85vw] max-w-[320px] bg-white border-r border-slate-200 flex flex-col shrink-0 lg:static lg:w-72 lg:flex z-[70] shadow-[5px_0_30px_rgba(0,0,0,0.05)]`}
      >
        {/* Header */}
        <div className="px-5 py-5 flex items-center justify-between border-b border-slate-100">
          <div>
            <h1 className="text-base font-black text-slate-900 tracking-tight">Dashboard</h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">@{user.profile?.name?.toLowerCase().replace(/\s+/g,'') || user.email.split('@')[0]}</p>
          </div>
          <div className="flex items-center gap-4">
            <button 
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsSidebarOpen(false);
              }}
              className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-all active:scale-90 flex items-center justify-center border border-slate-200 shadow-sm"
              aria-label="Close Sidebar"
            >
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#6366F1] to-[#8B5CF6] flex items-center justify-center text-white text-sm font-bold shadow-md shadow-indigo-500/20 cursor-default hidden xs:flex">
              {user.profile?.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
            </div>
          </div>
        </div>

        {/* Start New Chat Button */}
        <div className="px-4 py-5 shrink-0 border-b border-slate-100 bg-slate-50/50">
          <button onClick={() => setIsSearchModalOpen(true)} className="w-full relative group overflow-hidden bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 active:scale-95 text-indigo-950 rounded-2xl py-3.5 flex items-center justify-center gap-2.5 text-sm font-bold transition-all duration-300 shadow-sm hover:shadow-lg hover:shadow-indigo-500/10">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-indigo-500/5 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
            <svg className="text-indigo-500 group-hover:rotate-12 transition-transform duration-300" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <span className="relative z-10 tracking-wide">Start New Chat</span>
          </button>
        </div>

        {/* Contact list */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-2 pb-4 pt-2 space-y-1">
          {messages.filter((m, i, self) =>
            i === self.findIndex(t => t.user_email === m.user_email && t.user_email !== user.email)
          ).length > 0 ? (
            messages.filter((m, i, self) =>
              i === self.findIndex(t => t.user_email === m.user_email && t.user_email !== user.email)
            ).slice(0,10).map((chat, i) => {
              const contactEmail = chat.user_email;
              const contactName  = chat.user_name || contactEmail.split('@')[0];
              const initials     = contactName.slice(0,2).toUpperCase();
              const colors       = ['bg-[#6366F1]','bg-[#8B5CF6]','bg-pink-500','bg-amber-500','bg-teal-500'];
              const color        = colors[i % colors.length];
              const status       = getStatusLabel(contactEmail);
              const isActive     = selectedUser?.email === contactEmail;
              return (
                <div key={i} 
                  onClick={() => {
                    setSelectedUser({ email: contactEmail, name: contactName });
                    setIsSidebarOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3 py-3 rounded-2xl cursor-pointer group transition-all duration-300 relative overflow-hidden ${isActive ? 'bg-indigo-50 border border-indigo-100/50 shadow-sm' : 'hover:bg-slate-50 border border-transparent hover:border-slate-100/50'}`}>
                  {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-[#6366F1] rounded-r-full"></div>}
                  <div className={`w-11 h-11 rounded-full ${color} shrink-0 flex items-center justify-center text-white text-xs font-bold relative shadow-sm group-hover:scale-105 transition-transform`}>
                    {initials}
                    <span className={`presence-dot ${status.online ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`} style={{ border: '2px solid #ffffff' }} />
                  </div>
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className={`text-sm font-bold truncate transition-colors ${isActive ? 'text-indigo-950' : 'text-slate-800 group-hover:text-indigo-900'}`}>{contactName}</p>
                      {isActive && <div className="w-1.5 h-1.5 rounded-full bg-[#6366F1] shadow-[0_0_5px_rgba(99,102,241,0.5)]"></div>}
                    </div>
                    <p className={`text-[11px] truncate font-semibold transition-colors ${
                      status.online ? 'text-emerald-500' : 'text-slate-400 group-hover:text-slate-500'
                    }`}>
                      {status.online ? '● Online' : `Last seen ${status.text}`}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-10 sm:py-20 flex flex-col items-center gap-4 px-4 text-center">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center animate-[pulse_3s_ease-in-out_infinite] text-slate-400">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              </div>
              <div>
                <p className="text-sm text-slate-600 font-bold tracking-tight mb-1">No chats yet</p>
                <p className="text-xs text-slate-400 font-medium">Click 'Start New Chat'!</p>
              </div>
            </div>
          )}
        </div>
      </motion.aside>

      {/* MAIN CHAT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden bg-slate-50 relative z-10 transition-all">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #0f172a 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
        {/* Chat Header */}
        <header className="px-4 sm:px-6 py-4 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm flex items-center justify-between shrink-0 relative z-20">
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 active:scale-95 transition-all"
            >
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <div className="flex flex-col">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-none truncate max-w-[150px] sm:max-w-none">
                {selectedUser ? selectedUser.name : 'Main Channel'}
              </h2>
              {selectedUser ? (
                <div className="flex items-center gap-2 mt-1">
                  <div className={`w-2 h-2 rounded-full ${getStatusLabel(selectedUser.email).online ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`}></div>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${getStatusLabel(selectedUser.email).online ? 'text-emerald-500' : 'text-slate-400'}`}>
                    {getStatusLabel(selectedUser.email).online ? 'Online' : `Offline · ${getStatusLabel(selectedUser.email).text}`}
                  </span>
                </div>
              ) : (
                <div className={`flex items-center gap-2 mt-1`}>
                  <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_5px_rgba(99,102,241,0.5)] animate-pulse"></div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-500">Global Channel</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
             <div className={`hidden sm:flex px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest items-center gap-2 shadow-sm transition-all border ${isConnected ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100 animate-pulse'}`}>
               <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : 'bg-amber-500'}`}></span>
               {isConnected ? 'System Connected' : 'Syncing...'}
             </div>
            <button onClick={() => setIsSearchModalOpen(true)} className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-[#6366F1] hover:border-indigo-200 hover:shadow-md hover:-translate-y-0.5 flex items-center justify-center transition-all"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></button>
            <button 
              onClick={() => setIsInfoOpen(true)}
              className="xl:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 flex items-center justify-center transition-all"
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <button onClick={handleSignOut} className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200 hover:shadow-md hover:-translate-y-0.5 flex items-center justify-center transition-all">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-4 lg:px-6 py-6 space-y-4 relative z-10">
          
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-6 mt-[-10vh]">
              <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-indigo-50 to-purple-50 flex items-center justify-center relative shadow-inner border border-white">
                <div className="absolute inset-0 rounded-full border border-indigo-100 blur-sm animate-[pulse_3s_infinite]"></div>
                <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500/10 to-transparent rounded-full blur-2xl animate-[spin_10s_linear_infinite]"></div>
                <svg className="w-14 h-14 text-indigo-400 drop-shadow-sm animate-[bounce_3s_ease-in-out_infinite]" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
              </div>
              <div className="text-center">
                <p className="text-2xl font-black text-slate-800 tracking-tight mb-2">No messages yet</p>
                <p className="text-sm font-semibold text-slate-500">Be the first to break the ice!</p>
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMe    = msg.user_email === user.email;
              const name    = msg.user_name || msg.user_email.split('@')[0];
              const initial = name[0].toUpperCase();
              const time    = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const senderStatus = !isMe ? getStatusLabel(msg.user_email) : null;
              
              const animClass = isMe 
                ? "animate-[slide-in-right_0.4s_ease-out_forwards]" 
                : "animate-[slide-in-left_0.4s_ease-out_forwards]";
                
              return (
                <div key={msg.id || idx} className={`flex items-end gap-3 px-2 py-1 mx-auto max-w-5xl ${animClass} hover:opacity-100 transition-opacity ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  
                  {!isMe && (
                    <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-bold shadow-md bg-gradient-to-b from-slate-700 to-slate-900 border-2 border-white relative z-10 hover:scale-105 transition-transform cursor-pointer">
                      {initial}
                      <span className={`presence-dot ${senderStatus?.online ? 'bg-emerald-500' : 'bg-slate-400'}`} style={{ border: '2px solid white' }} />
                    </div>
                  )}
                  
                  <div className={`flex flex-col flex-1 min-w-0 ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`flex items-baseline gap-2 mb-1.5 px-1 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!isMe && <span className="text-sm font-bold text-slate-800">{name}</span>}
                      <span className="text-[11px] font-semibold text-slate-400">{time}</span>
                    </div>
                    
                    <div className={`relative group/msg transition-all duration-200 ${
                       isMe 
                       ? 'bg-gradient-to-tr from-[#6366F1] to-[#8B5CF6] text-white rounded-2xl rounded-tr-sm shadow-md shadow-indigo-500/20 hover:shadow-lg hover:shadow-indigo-500/30' 
                       : 'bg-white text-slate-800 rounded-2xl rounded-tl-sm shadow-sm border border-slate-100 hover:shadow-md hover:border-slate-200'
                    } ${msg.type === 'text' ? 'px-5 py-3.5' : 'p-2'}`}>
                       
                       {msg.type === 'image' && msg.file_url && (
                        <div className="rounded-[14px] overflow-hidden max-w-[280px] sm:max-w-md relative group-hover/msg:shadow-inner cursor-zoom-in border border-black/5">
                          <img src={msg.file_url} alt="img" className="w-full object-cover transition-transform duration-500 group-hover/msg:scale-105" onClick={() => window.open(msg.file_url, '_blank')} />
                        </div>
                      )}
                      
                      {msg.type === 'file' && msg.file_url && (
                        <a href={msg.file_url} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${isMe ? 'hover:bg-white/10' : 'bg-slate-50 hover:bg-slate-100 border border-slate-100'}`}>
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isMe ? 'bg-white/20 text-white' : 'bg-white border border-slate-200 text-indigo-500 shadow-sm'}`}>
                             <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                          </div>
                          <span className={`text-[15px] font-semibold truncate max-w-[200px] ${isMe ? 'text-white' : 'text-slate-700'}`}>{msg.file_name || 'Download file'}</span>
                        </a>
                      )}
                      
                      {msg.content && <p className="text-[15px] leading-relaxed break-words">{msg.content}</p>}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <footer className="px-4 lg:px-6 py-5 shrink-0 bg-transparent relative z-20">
          <div className="absolute inset-x-0 bottom-full h-24 bg-gradient-to-t from-slate-50 to-transparent pointer-events-none"></div>
          
          <form onSubmit={handleSendMessage} className="relative z-10 max-w-5xl mx-auto">
            <div className="flex items-center gap-2 bg-white/90 backdrop-blur-xl rounded-[2rem] p-2 border border-slate-200 shadow-[0_5px_20px_rgba(0,0,0,0.03)] focus-within:shadow-[0_10px_30px_rgba(99,102,241,0.1)] focus-within:border-indigo-300 transition-all duration-300 group/input hover:shadow-[0_8px_25px_rgba(0,0,0,0.06)]">
              
              <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-12 h-12 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 hover:rotate-12 rounded-full transition-all duration-300 disabled:opacity-30 shrink-0 mx-1">
                {uploading ? <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"/> : <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"/></svg>}
              </button>
              
              <input
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 bg-transparent text-[16px] text-slate-800 placeholder:text-slate-400 outline-none font-medium px-2 placeholder:transition-opacity focus:placeholder:opacity-50"
              />
              
              <button type="submit" disabled={!newMessage.trim() || uploading} className="w-12 h-12 bg-slate-900 hover:bg-gradient-to-tr hover:from-[#6366F1] hover:to-[#8B5CF6] disabled:bg-slate-200 active:scale-90 text-white rounded-full flex items-center justify-center transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-indigo-500/30 disabled:shadow-none shrink-0 group-focus-within:bg-[#6366F1] ml-1">
                <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" className="ml-1"><path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2L15 22 11 13 2 9l20-7z"/></svg>
              </button>
            </div>
          </form>
        </footer>
      </main>

      {/* RIGHT SIDEBAR */}
      <motion.aside 
        initial={false}
        animate={{ 
          x: (window.innerWidth < 1280) ? (isInfoOpen ? 0 : 400) : 0,
        }}
        transition={{ type: 'spring', damping: 28, stiffness: 200 }}
        className={`fixed inset-y-0 right-0 w-[85vw] max-w-[320px] bg-white border-l border-slate-200/60 flex flex-col overflow-y-auto custom-scrollbar shrink-0 z-[70] shadow-[-10px_0_30px_rgba(0,0,0,0.05)] xl:static xl:w-80 xl:flex`}
      >
        
        
        <style>{`
           @keyframes slide-in-right { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
           @keyframes slide-in-left { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
        `}</style>

        {/* Action buttons */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-100 bg-slate-50/50">
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsInfoOpen(false);
            }}
            className="xl:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all active:scale-90 shadow-sm"
            aria-label="Close Info"
          >
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
          <button className="flex-1 h-10 rounded-xl bg-indigo-50 text-indigo-600 font-bold text-sm hover:bg-indigo-600 hover:text-white transition-all shadow-sm flex items-center justify-center gap-2 group border border-indigo-100">
             <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" className="group-hover:scale-110 transition-transform"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg>
             Call
          </button>
          <button onClick={() => setIsSearchModalOpen(true)} className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-indigo-600 hover:border-indigo-200 hover:shadow-md transition-all flex items-center justify-center"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></button>
        </div>

        {/* Members */}
        <div className="px-6 pt-6 pb-2">
          <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Team Members</p>
          <div className="space-y-1.5">
            {[{ name: user.profile?.name || user.email.split('@')[0], email: user.email, label: 'You', isMe: true },
              ...suggestions.slice(0,4).map(p => ({ name: p.full_name || p.email?.split('@')[0], email: p.email, label: '', isMe: false }))
            ].map((m, i) => {
              const memberStatus = m.isMe ? { online: true } : getStatusLabel(m.email);
              return (
                <div key={i} className="flex items-center gap-3 py-2 px-2.5 -mx-2.5 rounded-2xl hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer group transition-all duration-300">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 relative shadow-sm group-hover:scale-105 transition-transform ${m.isMe ? 'bg-[#6366F1]' : 'bg-slate-700'}`}>
                    {m.name?.[0]?.toUpperCase()}
                    <span className={`presence-dot ${memberStatus.online ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`} style={{ border: '2px solid white' }} />
                  </div>
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="text-sm text-slate-800 font-bold truncate group-hover:text-indigo-700 transition-colors">{m.name}</p>
                    <p className={`text-[11px] font-semibold mt-0.5 flex items-center gap-1.5 ${
                      memberStatus.online ? 'text-emerald-500' : 'text-slate-400'
                    }`}>
                      {memberStatus.online && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.8)] animate-pulse" />}
                      {memberStatus.online ? 'Active now' : `Last seen ${getStatusLabel(m.email).text}`}
                    </p>
                  </div>
                  {m.label && <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 uppercase tracking-widest">{m.label}</span>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-slate-100 mx-6 my-4"></div>

        {/* Files section */}
        <div className="px-6 pb-6">
          <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Shared Media</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-100 cursor-pointer group transition-all">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500 group-hover:text-indigo-600 group-hover:border-indigo-200 transition-colors shadow-sm">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/></svg>
              </div>
              <span className="text-sm font-bold text-slate-700 group-hover:text-indigo-800 transition-colors flex-1">{messages.filter(m=>m.type==='image').length} photos</span>
            </div>
            <div className="flex items-center gap-3 py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-100 cursor-pointer group transition-all">
              <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500 group-hover:text-indigo-600 group-hover:border-indigo-200 transition-colors shadow-sm">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
              </div>
              <span className="text-sm font-bold text-slate-700 group-hover:text-indigo-800 transition-colors flex-1">{messages.filter(m=>m.type==='file').length} documents</span>
            </div>
          </div>
          {/* Recent images grid */}
          {messages.filter(m=>m.type==='image'&&m.file_url).length > 0 && (
            <div className="grid grid-cols-2 gap-2 mt-4">
              {messages.filter(m=>m.type==='image'&&m.file_url).slice(-4).map((m,i)=>(
                <div key={i} className="rounded-xl overflow-hidden border border-slate-200 shadow-sm aspect-square bg-slate-100">
                  <img src={m.file_url} alt="media" className="w-full h-full object-cover cursor-zoom-in hover:scale-110 transition-transform duration-500" onClick={()=>window.open(m.file_url,'_blank')}/>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.aside>

      <AnimatePresence>
        {isInfoOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[65] xl:hidden"
            onClick={() => setIsInfoOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Search User Modal - Premium Light Mode */}
      {isSearchModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-10">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md animate-fade-in"
            onClick={() => setIsSearchModalOpen(false)}
          ></div>
          
          <div className="w-full max-w-3xl bg-white rounded-[3rem] overflow-hidden flex flex-col relative z-20 shadow-[0_20px_60px_rgba(0,0,0,0.1)] border border-slate-200 animate-[slide-up_0.3s_ease-out]">
            <div className="p-10 pb-0 flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-black text-slate-900 mb-2 tracking-tight">Global Directory</h2>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase tracking-widest rounded-full border border-indigo-100">Network Search</span>
                </div>
              </div>
              <button 
                onClick={() => setIsSearchModalOpen(false)}
                className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-all shadow-sm active:scale-95 group/close"
              >
                <svg width="24" height="24" className="group-hover/close:rotate-90 transition-transform duration-300" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"></path></svg>
              </button>
            </div>
            
            <div className="p-10">
              <div className="relative group mb-10">
                <input 
                  type="text" 
                  placeholder="Find connections..." 
                  className="w-full bg-slate-50 border-2 border-slate-200 focus:bg-white focus:border-indigo-400 focus:shadow-[0_0_20px_rgba(99,102,241,0.1)] rounded-[2rem] px-10 py-6 text-xl transition-all outline-none text-slate-900 font-bold placeholder:text-slate-400 placeholder:font-medium"
                  autoFocus
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <div className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                   <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </div>
              </div>
              
              <div className="max-h-[400px] overflow-y-auto custom-scrollbar pr-4 space-y-4">
                {(searchQuery ? searchResults : allProfiles).map((p) => (
                  <div 
                    key={p.id} 
                    className="flex items-center gap-6 p-6 rounded-[2rem] bg-white border border-slate-200 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5 cursor-pointer group/item transition-all duration-300 hover:-translate-y-1"
                    onClick={() => {
                      setSelectedUser({ 
                        email: p.email, 
                        name: p.full_name || p.email.split('@')[0] 
                      });
                      setIsSearchModalOpen(false);
                      setSearchQuery('');
                    }}
                  >
                    <div className="relative shrink-0">
                      <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-50 overflow-hidden shadow-sm border border-indigo-100">
                        <img src={p.avatar_url || 'https://ui-avatars.com/api/?name=U'} className="w-full h-full object-cover group-hover/item:scale-110 transition-transform duration-500" alt={p.full_name} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-3 mb-1">
                        <h3 className="text-lg font-black text-slate-900 truncate group-hover/item:text-indigo-600 transition-colors tracking-tight">{p.full_name || p.email.split('@')[0]}</h3>
                      </div>
                      <p className="text-sm font-medium text-slate-500 truncate">{p.email}</p>
                    </div>
                    <button className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center group-hover/item:bg-indigo-600 group-hover/item:text-white group-hover/item:border-indigo-600 transition-all shadow-sm transform active:scale-95">
                       <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"></path></svg>
                    </button>
                  </div>
                ))}
                {(searchQuery ? searchResults : allProfiles).length === 0 && (
                  <div className="text-center py-16 opacity-60 flex flex-col items-center gap-4">
                     <div className="w-20 h-20 rounded-[2rem] bg-slate-50 flex items-center justify-center border-2 border-dashed border-slate-300 text-slate-400">
                        <svg className="w-10 h-10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
                     </div>
                     <p className="text-lg font-bold text-slate-500">No users found</p>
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
