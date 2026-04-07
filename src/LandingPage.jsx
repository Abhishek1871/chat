import React, { useState, useEffect, useRef } from 'react';

/* ─── Scroll-reveal hook ─────────────────────────────────────────── */
function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

/* ─── Animated counter ───────────────────────────────────────────── */
function Counter({ target, suffix = '' }) {
  const [count, setCount] = useState(0);
  const [ref, visible] = useReveal(0.5);
  useEffect(() => {
    if (!visible) return;
    let start = 0;
    const step = Math.ceil(target / 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [visible, target]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

/* ─── NavBar ─────────────────────────────────────────────────────── */
function Navbar({ onGetStarted }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  return (
    <header className={`lp-navbar ${scrolled ? 'lp-navbar--scrolled' : ''}`}>
      <div className="lp-container lp-navbar__inner">
        <a href="#" className="lp-logo" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <div className="lp-logo__icon">
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="lp-logo__text">NexChat</span>
        </a>

        <nav className={`lp-nav ${menuOpen ? 'lp-nav--open' : ''}`}>
          {['features', 'how-it-works', 'testimonials'].map(id => (
            <button key={id} className="lp-nav__link" onClick={() => scrollTo(id)}>
              {id === 'how-it-works' ? 'How It Works' : id.charAt(0).toUpperCase() + id.slice(1)}
            </button>
          ))}
          <button className="lp-btn lp-btn--ghost" onClick={() => { onGetStarted('signin'); setMenuOpen(false); }}>Sign In</button>
          <button className="lp-btn lp-btn--primary" onClick={() => { onGetStarted('signup'); setMenuOpen(false); }}>Get Started Free</button>
        </nav>

        <button className="lp-hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
          <span className={menuOpen ? 'open' : ''}></span>
          <span className={menuOpen ? 'open' : ''}></span>
          <span className={menuOpen ? 'open' : ''}></span>
        </button>
      </div>
    </header>
  );
}

/* ─── Hero ───────────────────────────────────────────────────────── */
function Hero({ onGetStarted }) {
  const messages = [
    { name: 'Alex', text: 'Hey team! Just pushed the new feature 🚀', time: '10:32 AM', me: false },
    { name: 'Sara', text: 'Looks amazing! Testing it now...', time: '10:33 AM', me: false },
    { name: 'You', text: 'Just deployed to production ✅', time: '10:34 AM', me: true },
    { name: 'Alex', text: 'NexChat keeps us all in sync ⚡', time: '10:35 AM', me: false },
  ];
  const [visibleMsgs, setVisibleMsgs] = useState([]);

  useEffect(() => {
    messages.forEach((_, i) => {
      setTimeout(() => setVisibleMsgs(prev => [...prev, i]), 600 + i * 500);
    });
  }, []);

  return (
    <section className="lp-hero" id="hero">
      {/* Decorative blobs */}
      <div className="lp-blob lp-blob--1"></div>
      <div className="lp-blob lp-blob--2"></div>
      <div className="lp-blob lp-blob--3"></div>

      <div className="lp-container lp-hero__inner">
        <div className="lp-hero__content">
          <div className="lp-badge">
            <span className="lp-badge__dot"></span>
            Real-time · Secure · Effortless
          </div>
          <h1 className="lp-hero__title">
            Communication <br />
            <span className="lp-gradient-text">Reimagined</span> for <br />
            Modern Teams
          </h1>
          <p className="lp-hero__sub">
            NexChat brings your team together with lightning-fast messaging, seamless file sharing, and powerful collaboration tools — all in one beautiful place.
          </p>
          <div className="lp-hero__actions">
            <button className="lp-btn lp-btn--primary lp-btn--lg" onClick={() => onGetStarted('signup')}>
              Start for Free
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <button className="lp-btn lp-btn--outline lp-btn--lg" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4V8z" fill="currentColor" stroke="none"/></svg>
              See Features
            </button>
          </div>
          <div className="lp-hero__stats">
            <div className="lp-hero__stat">
              <strong><Counter target={50000} suffix="+" /></strong>
              <span>Active Users</span>
            </div>
            <div className="lp-stat-divider" />
            <div className="lp-hero__stat">
              <strong><Counter target={99} suffix="%" /></strong>
              <span>Uptime SLA</span>
            </div>
            <div className="lp-stat-divider" />
            <div className="lp-hero__stat">
              <strong><Counter target={200} suffix="ms" /></strong>
              <span>Avg. Latency</span>
            </div>
          </div>
        </div>

        {/* Chat mockup */}
        <div className="lp-hero__mockup">
          <div className="lp-mockup-window">
            <div className="lp-mockup-window__bar">
              <span></span><span></span><span></span>
              <p>NexChat — Team Channel</p>
            </div>
            <div className="lp-mockup-sidebar">
              {['# general', '# design', '# dev', '🔒 alex', '🔒 sara'].map((ch, i) => (
                <div key={i} className={`lp-mockup-channel ${i === 0 ? 'active' : ''}`}>{ch}</div>
              ))}
            </div>
            <div className="lp-mockup-chat">
              <div className="lp-mockup-chat__messages">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`lp-mockup-msg ${msg.me ? 'lp-mockup-msg--me' : ''} ${visibleMsgs.includes(i) ? 'lp-mockup-msg--visible' : ''}`}
                  >
                    {!msg.me && <div className="lp-mockup-avatar">{msg.name[0]}</div>}
                    <div className="lp-mockup-bubble">
                      {!msg.me && <span className="lp-mockup-name">{msg.name}</span>}
                      <p>{msg.text}</p>
                      <span className="lp-mockup-time">{msg.time}</span>
                    </div>
                  </div>
                ))}
                <div className="lp-mockup-typing">
                  <span></span><span></span><span></span>
                  <p>Sara is typing...</p>
                </div>
              </div>
              <div className="lp-mockup-input">
                <span>Message #general</span>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 2L11 13M22 2L15 22 11 13 2 9l20-7z" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
            </div>
          </div>
          {/* Floating badges */}
          <div className="lp-float-badge lp-float-badge--1">
            <svg width="14" height="14" fill="none" stroke="#10b981" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Message Delivered
          </div>
          <div className="lp-float-badge lp-float-badge--2">
            <span className="lp-float-badge__pulse"></span>
            🔴 Live · 3 online
          </div>
          <div className="lp-float-badge lp-float-badge--3">
            🔒 End-to-End Encrypted
          </div>
        </div>
      </div>

      {/* Wave divider */}
      <div className="lp-wave">
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
          <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="#f8faff"/>
        </svg>
      </div>
    </section>
  );
}

/* ─── Features ───────────────────────────────────────────────────── */
const FEATURES = [
  {
    icon: (
      <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M13 10V3L4 14h7v7l9-11h-7z" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    title: 'Lightning Fast',
    desc: 'Messages delivered in under 200ms globally. No lag, no delay — just instant communication.',
    color: '#f59e0b',
    bg: '#fffbeb',
  },
  {
    icon: (
      <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
      </svg>
    ),
    title: 'End-to-End Encrypted',
    desc: 'Every message is encrypted in transit and at rest. Your conversations stay private — always.',
    color: '#10b981',
    bg: '#ecfdf5',
  },
  {
    icon: (
      <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M15 10l4.553-2.069A1 1 0 0121 8.806V15.2a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    title: 'HD Video Calls',
    desc: 'Crystal-clear video and audio calls for up to 100 participants. Work face-to-face, anywhere.',
    color: '#6366f1',
    bg: '#eef2ff',
  },
  {
    icon: (
      <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/><path d="M13 3v6h6"/>
      </svg>
    ),
    title: 'Smart File Sharing',
    desc: 'Share documents, images, and files up to 5GB. Preview them instantly without downloads.',
    color: '#ec4899',
    bg: '#fdf2f8',
  },
  {
    icon: (
      <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
      </svg>
    ),
    title: 'Team Channels',
    desc: 'Organize conversations by team, project, or topic. Keep everything structured and searchable.',
    color: '#3b82f6',
    bg: '#eff6ff',
  },
  {
    icon: (
      <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/>
      </svg>
    ),
    title: 'App Integrations',
    desc: 'Connect with 500+ tools like Slack, Notion, GitHub, and more to automate your workflow.',
    color: '#8b5cf6',
    bg: '#f5f3ff',
  },
];

function Features() {
  const [ref, visible] = useReveal(0.1);
  return (
    <section className="lp-section" id="features" style={{ background: '#f8faff' }}>
      <div className="lp-container">
        <div className={`lp-section-head ${visible ? 'lp-reveal' : ''}`} ref={ref}>
          <div className="lp-section-label">Features</div>
          <h2 className="lp-section-title">Everything your team needs</h2>
          <p className="lp-section-sub">Powerful tools designed to make collaboration feel effortless and enjoyable for teams of all sizes.</p>
        </div>
        <div className="lp-features-grid">
          {FEATURES.map((f, i) => {
            const [cardRef, cardVisible] = useReveal(0.1);
            return (
              <div
                key={i}
                ref={cardRef}
                className={`lp-feature-card ${cardVisible ? 'lp-reveal' : ''}`}
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                <div className="lp-feature-card__icon" style={{ background: f.bg, color: f.color }}>
                  {f.icon}
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
                <div className="lp-feature-card__line" style={{ background: f.color }}></div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── How It Works ───────────────────────────────────────────────── */
const STEPS = [
  {
    num: '01',
    title: 'Create Your Account',
    desc: 'Sign up in seconds with your email or Google. No credit card required. Start your free trial instantly.',
    icon: (
      <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Set Up Your Workspace',
    desc: 'Create channels for your teams, projects, or topics. Invite members in one click and customize your space.',
    icon: (
      <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Connect Your Tools',
    desc: 'Integrate with your favorite apps. Get notifications, automate workflows, and keep everything in one place.',
    icon: (
      <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/>
      </svg>
    ),
  },
  {
    num: '04',
    title: 'Start Collaborating',
    desc: 'Message in real time, share files, jump on video calls, and get more done — together, from anywhere.',
    icon: (
      <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
      </svg>
    ),
  },
];

function HowItWorks() {
  const [ref, visible] = useReveal(0.1);
  return (
    <section className="lp-section lp-hiw" id="how-it-works">
      <div className="lp-container">
        <div className={`lp-section-head ${visible ? 'lp-reveal' : ''}`} ref={ref}>
          <div className="lp-section-label">How It Works</div>
          <h2 className="lp-section-title">Up and running in minutes</h2>
          <p className="lp-section-sub">Four simple steps to transform how your team communicates and collaborates.</p>
        </div>
        <div className="lp-steps">
          {STEPS.map((step, i) => {
            const [sRef, sVis] = useReveal(0.1);
            return (
              <div key={i} ref={sRef} className={`lp-step ${sVis ? 'lp-reveal' : ''}`} style={{ transitionDelay: `${i * 100}ms` }}>
                <div className="lp-step__num">{step.num}</div>
                <div className="lp-step__icon">{step.icon}</div>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
                {i < STEPS.length - 1 && <div className="lp-step__connector" />}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── Stats ──────────────────────────────────────────────────────── */
function Stats() {
  const [ref, visible] = useReveal(0.2);
  const items = [
    { value: 50000, suffix: '+', label: 'Active Teams' },
    { value: 2, suffix: 'B+', label: 'Messages Sent' },
    { value: 150, suffix: '+', label: 'Countries' },
    { value: 99.9, suffix: '%', label: 'Uptime' },
  ];
  return (
    <section className="lp-stats-section" ref={ref}>
      <div className="lp-container">
        <div className="lp-stats-grid">
          {items.map((item, i) => (
            <div key={i} className={`lp-stat-item ${visible ? 'lp-reveal' : ''}`} style={{ transitionDelay: `${i * 100}ms` }}>
              <strong>
                {visible ? (
                  item.value === 99.9
                    ? <>99.9{item.suffix}</>
                    : item.value === 2
                      ? <>2{item.suffix}</>
                      : <Counter target={item.value} suffix={item.suffix} />
                ) : '0'}
              </strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Testimonials ───────────────────────────────────────────────── */
const TESTIMONIALS = [
  {
    quote: "NexChat completely transformed how our remote team communicates. The real-time sync is flawless and the UI is just *chef's kiss*.",
    name: 'Jordan Kim',
    role: 'CTO at Verve Tech',
    initials: 'JK',
    color: '#6366f1',
    stars: 5,
  },
  {
    quote: "We migrated from Slack and never looked back. NexChat is faster, cleaner, and the file sharing is incredible.",
    name: 'Maria Cruz',
    role: 'Product Manager at Buildify',
    initials: 'MC',
    color: '#ec4899',
    stars: 5,
  },
  {
    quote: "The encrypted channels feature gave our legal team the confidence they needed to use a messaging platform for sensitive discussions.",
    name: 'Daniel Osei',
    role: 'Head of Legal, Crescendo',
    initials: 'DO',
    color: '#10b981',
    stars: 5,
  },
  {
    quote: "Setup took under 5 minutes. We had our whole engineering team on it within the hour. Absolutely seamless onboarding.",
    name: 'Priya Sharma',
    role: 'Engineering Lead at Navix',
    initials: 'PS',
    color: '#f59e0b',
    stars: 5,
  },
  {
    quote: "Video calls have never been this smooth. I can switch from chat to a call in one click with my entire team. Brilliant.",
    name: 'Tom Becker',
    role: 'Director of Design, Motif',
    initials: 'TB',
    color: '#3b82f6',
    stars: 5,
  },
  {
    quote: "The integrations are extensive and the API is a joy to work with. We built custom bots in a weekend. Highly recommended.",
    name: 'Lena Vogt',
    role: 'Backend Dev, Stackframe',
    initials: 'LV',
    color: '#8b5cf6',
    stars: 5,
  },
];

function Stars({ count }) {
  return (
    <div className="lp-stars">
      {Array.from({ length: count }).map((_, i) => (
        <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="#f59e0b">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      ))}
    </div>
  );
}

function Testimonials() {
  const [ref, visible] = useReveal(0.1);
  return (
    <section className="lp-section lp-testimonials" id="testimonials" style={{ background: '#f8faff' }}>
      <div className="lp-container">
        <div className={`lp-section-head ${visible ? 'lp-reveal' : ''}`} ref={ref}>
          <div className="lp-section-label">Testimonials</div>
          <h2 className="lp-section-title">Loved by teams worldwide</h2>
          <p className="lp-section-sub">Join thousands of teams that have already made NexChat their home for collaboration.</p>
        </div>
        <div className="lp-testimonials-grid">
          {TESTIMONIALS.map((t, i) => {
            const [tRef, tVis] = useReveal(0.1);
            return (
              <div key={i} ref={tRef} className={`lp-testimonial-card ${tVis ? 'lp-reveal' : ''}`} style={{ transitionDelay: `${i * 80}ms` }}>
                <Stars count={t.stars} />
                <blockquote>"{t.quote}"</blockquote>
                <div className="lp-testimonial-author">
                  <div className="lp-testimonial-avatar" style={{ background: t.color + '20', color: t.color }}>{t.initials}</div>
                  <div>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── CTA ────────────────────────────────────────────────────────── */
function CTA({ onGetStarted }) {
  const [ref, visible] = useReveal(0.2);
  return (
    <section className="lp-cta" id="cta">
      <div className="lp-cta__blob lp-cta__blob--1"></div>
      <div className="lp-cta__blob lp-cta__blob--2"></div>
      <div className="lp-container">
        <div className={`lp-cta__inner ${visible ? 'lp-reveal' : ''}`} ref={ref}>
          <div className="lp-cta__icon">
            <svg width="36" height="36" fill="none" stroke="white" strokeWidth="2.5" viewBox="0 0 24 24">
              <path d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h2>Ready to transform your team's communication?</h2>
          <p>Start your 14-day free trial. No credit card required. Cancel anytime.</p>
          <div className="lp-cta__actions">
            <button className="lp-btn lp-btn--white lp-btn--lg" onClick={() => onGetStarted('signup')}>
              Get Started — It's Free
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <p className="lp-cta__disclaimer">✓ Free 14-day trial &nbsp; ✓ No credit card &nbsp; ✓ Cancel anytime</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ─────────────────────────────────────────────────────── */
function Footer({ onGetStarted }) {
  const links = {
    Product: ['Features', 'How It Works', 'Pricing', 'Changelog', 'Roadmap'],
    Company: ['About', 'Blog', 'Careers', 'Press Kit', 'Contact'],
    Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Security'],
    Support: ['Documentation', 'API Reference', 'Status Page', 'Community'],
  };

  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="lp-footer__top">
          <div className="lp-footer__brand">
            <a href="#" className="lp-logo" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <div className="lp-logo__icon">
                <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="lp-logo__text">NexChat</span>
            </a>
            <p>Communication reimagined. Powerful, private, and built for the teams that move fast.</p>
            <div className="lp-footer__socials">
              {['twitter', 'github', 'linkedin'].map(s => (
                <a key={s} href="#" className="lp-social-icon" aria-label={s}>
                  {s === 'twitter' && <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z"/></svg>}
                  {s === 'github' && <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"/></svg>}
                  {s === 'linkedin' && <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>}
                </a>
              ))}
            </div>
          </div>
          <div className="lp-footer__links">
            {Object.entries(links).map(([category, items]) => (
              <div key={category} className="lp-footer__link-col">
                <h4>{category}</h4>
                <ul>
                  {items.map(item => (
                    <li key={item}><a href="#">{item}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="lp-footer__bottom">
          <p>© 2026 NexChat, Inc. All rights reserved.</p>
          <button className="lp-btn lp-btn--primary" onClick={() => onGetStarted('signup')}>Get Started Free</button>
        </div>
      </div>
    </footer>
  );
}

/* ─── Main Export ────────────────────────────────────────────────── */
export default function LandingPage({ onGetStarted }) {
  return (
    <div className="lp-root">
      <Navbar onGetStarted={onGetStarted} />
      <Hero onGetStarted={onGetStarted} />
      <Features />
      <Stats />
      <HowItWorks />
      <Testimonials />
      <CTA onGetStarted={onGetStarted} />
      <Footer onGetStarted={onGetStarted} />
    </div>
  );
}
