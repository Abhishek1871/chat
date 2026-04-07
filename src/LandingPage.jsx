import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, Zap, Shield, Video, Share2, Users, 
  ArrowRight, CheckCircle2, Lock, Activity,
  Menu, X, PlayCircle
} from 'lucide-react';

// --- Reusable Variants ---
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

// --- Components ---

function Navbar({ onGetStarted }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Features', href: '#features' },
    { name: 'How it Works', href: '#how-it-works' },
    { name: 'Demo', href: '#demo' },
    { name: 'Testimonials', href: '#testimonials' },
  ];

  return (
    <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm py-4' : 'bg-transparent py-6'}`}>
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        <a href="#" className="flex items-center gap-2 group">
          <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-cyan-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-shadow">
            <MessageSquare className="w-5 h-5" />
          </div>
          <span className="text-xl font-black tracking-tight text-slate-900">NexChat</span>
        </a>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <a key={link.name} href={link.href} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              {link.name}
            </a>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-4">
          <button onClick={() => onGetStarted('signin')} className="text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
            Sign In
          </button>
          <button onClick={() => onGetStarted('signup')} className="text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-full shadow-lg shadow-slate-900/20 hover:shadow-slate-900/30 transition-all active:scale-95">
            Get Started
          </button>
        </div>

        {/* Mobile Toggle */}
        <button className="md:hidden text-slate-900" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-slate-200 overflow-hidden"
          >
            <div className="px-6 py-6 flex flex-col gap-4">
              {navLinks.map((link) => (
                <a key={link.name} href={link.href} onClick={() => setMenuOpen(false)} className="text-lg font-semibold text-slate-700">
                  {link.name}
                </a>
              ))}
              <hr className="border-slate-100" />
              <button onClick={() => { setMenuOpen(false); onGetStarted('signin'); }} className="text-lg font-semibold text-slate-700 text-left">Sign In</button>
              <button onClick={() => { setMenuOpen(false); onGetStarted('signup'); }} className="text-lg font-bold bg-indigo-600 text-white px-5 py-3 rounded-xl text-center shadow-lg shadow-indigo-500/20">Get Started Free</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function Hero({ onGetStarted }) {
  return (
    <section className="relative pt-32 pb-20 md:pt-48 md:pb-32 overflow-hidden flex items-center justify-center min-h-screen">
      {/* Background Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-gradient-to-tr from-indigo-100 to-cyan-50 rounded-[100%] blur-3xl -z-10 opacity-70"></div>
      
      <div className="max-w-7xl mx-auto px-6 relative z-10 w-full grid lg:grid-cols-2 gap-16 items-center">
        
        {/* Text Content */}
        <motion.div 
          initial="hidden" animate="visible" variants={staggerContainer}
          className="text-center lg:text-left"
        >
          <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-md border border-slate-200/60 shadow-sm mb-8">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
            </span>
            <span className="text-sm font-bold text-slate-700 tracking-wide uppercase">Real-time messaging platform</span>
          </motion.div>

          <motion.h1 variants={fadeInUp} className="text-5xl lg:text-7xl font-black text-slate-900 leading-[1.1] tracking-tight mb-6">
            Connect Instantly,<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-500">Chat Seamlessly.</span>
          </motion.h1>

          <motion.p variants={fadeInUp} className="text-lg lg:text-xl text-slate-600 mb-10 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Experience lightning-fast communication with premium security and an interface your team will instantly love.
          </motion.p>

          <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
            <button onClick={() => onGetStarted('signup')} className="w-full sm:w-auto px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold tracking-wide flex items-center justify-center gap-2 shadow-xl shadow-slate-900/20 transition-all hover:-translate-y-1 active:scale-95">
              Start Chatting <ArrowRight className="w-5 h-5" />
            </button>
            <button onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })} className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-slate-50 text-slate-900 rounded-2xl font-bold tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-slate-200/50 border border-slate-100 transition-all hover:-translate-y-1 active:scale-95">
              Learn More <PlayCircle className="w-5 h-5 text-indigo-500" />
            </button>
          </motion.div>
        </motion.div>

        {/* Hero Visuals (Mock Chat) */}
        <motion.div 
          initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.2 }}
          className="relative lg:h-[600px] flex items-center justify-center p-4 lg:p-0"
        >
          {/* Glass Mockup */}
          <div className="w-full max-w-md bg-white/60 backdrop-blur-2xl border border-white rounded-[2.5rem] shadow-2xl p-6 relative z-20">
            {/* Header */}
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-pink-500 to-orange-400 p-[2px]">
                <img src="https://ui-avatars.com/api/?name=Sara+Smith&background=fff&color=000" alt="Avatar" className="rounded-full w-full h-full border-2 border-white" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-lg">Sara Smith</h4>
                <p className="text-xs font-semibold text-emerald-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Online</p>
              </div>
            </div>
            
            {/* Messages */}
            <div className="space-y-4 mb-6">
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="flex gap-3">
                <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-sm text-sm text-slate-700 shadow-sm">Hey! Did you check out the new design? 🎨</div>
              </motion.div>
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 2.5 }} className="flex gap-3 justify-end items-end">
                <div className="bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white p-4 rounded-2xl rounded-tr-sm text-sm shadow-md shadow-indigo-500/20">It looks absolutely premium! The animations are so smooth. ✨</div>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 4 }} className="flex gap-3">
                <div className="bg-slate-100 px-4 py-3 rounded-2xl rounded-tl-sm text-sm shadow-sm flex items-center gap-2">
                  <span className="flex space-x-1">
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full"></motion.div>
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full"></motion.div>
                    <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full"></motion.div>
                  </span>
                </div>
              </motion.div>
            </div>

            {/* Input */}
            <div className="relative">
              <input type="text" placeholder="Type a message..." disabled className="w-full bg-white border border-slate-200 rounded-full px-5 py-3.5 text-sm shadow-inner pr-12" />
              <button className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-md">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Floating Accents */}
          <motion.div animate={{ y: [0, -15, 0] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }} className="absolute -top-10 -right-10 w-32 h-32 bg-cyan-400/20 rounded-full blur-2xl z-10"></motion.div>
          <motion.div animate={{ y: [0, 20, 0] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl z-10"></motion.div>
          
          <motion.div initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.5, type: 'spring' }} className="absolute top-10 -left-8 bg-white p-3 rounded-2xl shadow-xl border border-slate-100 z-30 flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600"><Shield className="w-5 h-5" /></div>
            <div><p className="font-bold text-sm text-slate-800">Secure</p><p className="text-xs text-slate-500">E2E Encrypted</p></div>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}

function Features() {
  const features = [
    { icon: <Zap />, title: "Real-time Messaging", desc: "Experience instant message delivery with zero delay.", color: "text-amber-500", bg: "bg-amber-100" },
    { icon: <Share2 />, title: "Media Sharing", desc: "Drag and drop high-res files, videos, and photos instantly.", color: "text-blue-500", bg: "bg-blue-100" },
    { icon: <Users />, title: "Group Chats", desc: "Create dedicated spaces for your teams, projects, or friends.", color: "text-pink-500", bg: "bg-pink-100" },
    { icon: <Lock />, title: "End-to-End Security", desc: "Enterprise-grade encryption keeps your data completely private.", color: "text-emerald-500", bg: "bg-emerald-100" },
    { icon: <Activity />, title: "Online Status", desc: "Know exactly who's active right now with real-time indicators.", color: "text-indigo-500", bg: "bg-indigo-100" },
    { icon: <Video />, title: "Crystal Clear Voice", desc: "Seamless integrated calling for when typing isn't enough.", color: "text-purple-500", bg: "bg-purple-100" }
  ];

  return (
    <section id="features" className="py-24 bg-white relative z-20">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeInUp} className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-indigo-600 font-bold tracking-wider uppercase text-sm mb-3">Core Features</h2>
          <h3 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">Designed for modern teams</h3>
          <p className="text-lg text-slate-600">Everything you need to communicate efficiently, securely, and brilliantly—built directly into one platform.</p>
        </motion.div>

        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer} className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((f, i) => (
            <motion.div key={i} variants={fadeInUp} whileHover={{ y: -8 }} className="bg-slate-50 border border-slate-100 p-8 rounded-[2rem] hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-300 group">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${f.bg} ${f.color} mb-6 group-hover:scale-110 transition-transform duration-300`}>
                {React.cloneElement(f.icon, { className: 'w-7 h-7' })}
              </div>
              <h4 className="text-xl font-bold text-slate-900 mb-3">{f.title}</h4>
              <p className="text-slate-600 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { num: '01', title: 'Sign up for free', desc: 'Create an account seamlessly with email or OAuth in under a minute.' },
    { num: '02', title: 'Add your friends', desc: 'Invite people via secure links or search the global discovery hub.' },
    { num: '03', title: 'Start chatting', desc: 'Jump straight into real-time conversations, groups, and sharing.' },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-slate-50 relative overflow-hidden">
      <div className="absolute inset-0 bg-white/40" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #e2e8f0 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp}>
            <h2 className="text-indigo-600 font-bold tracking-wider uppercase text-sm mb-3">How It Works</h2>
            <h3 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight mb-6">Effortless setup. <br/>Instant value.</h3>
            <p className="text-lg text-slate-600 mb-10">We removed the friction so you can focus on what matters: the conversation.</p>
            
            <div className="space-y-8">
              {steps.map((step, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.2 }} viewport={{ once: true }} className="flex gap-6">
                  <div className="flex-shrink-0 w-14 h-14 bg-white rounded-2xl shadow-md border border-slate-100 flex items-center justify-center text-xl font-black text-indigo-600">
                    {step.num}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-slate-900 mb-2">{step.title}</h4>
                    <p className="text-slate-600">{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
          
          <motion.div initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="relative bg-gradient-to-tr from-indigo-600 to-cyan-500 rounded-[3rem] p-8 md:p-12 shadow-2xl overflow-hidden text-white">
            <div className="absolute inset-0 bg-white/10 backdrop-blur-3xl"></div>
            <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-[2rem] border border-white/20 p-8 shadow-inner">
              <h4 className="text-2xl font-black mb-6">Create Account</h4>
              <div className="space-y-4">
                <div className="h-12 bg-white/20 rounded-xl"></div>
                <div className="h-12 bg-white/20 rounded-xl"></div>
                <div className="h-14 bg-white rounded-xl flex items-center justify-center font-bold text-indigo-600 uppercase tracking-wide mt-6">Continue</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Demo() {
  return (
    <section id="demo" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeInUp} className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Focus on the conversation</h2>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="max-w-4xl mx-auto bg-slate-50 border border-slate-200 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row h-[500px]">
          {/* Sidebar */}
          <div className="w-full md:w-80 border-r border-slate-200 bg-white p-6 hidden md:block">
             <h3 className="text-xl font-black mb-6">Chats</h3>
             <div className="space-y-4">
                {[1,2,3,4].map((i) => (
                  <div key={i} className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer ${i === 1 ? 'bg-indigo-50 border border-indigo-100' : 'hover:bg-slate-50 transition-colors'}`}>
                    <div className="w-12 h-12 rounded-full border border-slate-200 bg-slate-100 flex-shrink-0 overflow-hidden">
                       <img src={`https://ui-avatars.com/api/?name=User+${i}&background=random`} alt="User" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <div className="flex justify-between items-center"><h4 className="font-bold text-slate-900 truncate">User {i}</h4><span className="text-xs text-slate-400">12:30</span></div>
                      <p className="text-sm text-slate-500 truncate">Hey, how are you?</p>
                    </div>
                  </div>
                ))}
             </div>
          </div>
          {/* Chat Area */}
          <div className="flex-1 flex flex-col bg-slate-50 relative">
             <div className="p-6 border-b border-slate-200 bg-white flex justify-between items-center">
               <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 relative">
                    <img src="https://ui-avatars.com/api/?name=User+1&background=random" alt="Avatar"/>
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></div>
                  </div>
                  <div><h4 className="font-bold text-slate-900">User 1</h4></div>
               </div>
               <div className="flex gap-4 text-slate-400">
                  <Video className="w-5 h-5 cursor-pointer hover:text-indigo-600 transition-colors"/>
               </div>
             </div>
             <div className="flex-1 p-6 overflow-hidden flex flex-col justify-end gap-4 space-y-4">
               <div className="flex gap-3">
                 <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-sm text-slate-700 shadow-sm max-w-[80%]">Looks incredibly cohesive!</div>
               </div>
               <div className="flex gap-3 justify-end items-end">
                 <div className="bg-indigo-600 text-white p-4 rounded-2xl rounded-tr-sm shadow-md max-w-[80%]">That's what premium SaaS design does!</div>
               </div>
               <motion.div animate={{ opacity: [0, 1] }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }} className="flex gap-3 items-center text-sm text-slate-400 px-2 font-medium">
                  User 1 is typing...
               </motion.div>
             </div>
             <div className="p-4 bg-white border-t border-slate-200">
               <div className="bg-slate-100 rounded-full px-6 py-4 text-slate-400 text-sm">Send a message...</div>
             </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Testimonials() {
  const reviews = [
    { text: "NexChat replaced Slack for our entire dev team. It's significantly faster and the UI is incredibly refined.", name: "Marcus T.", role: "CTO, TechFlow", bg: "bg-blue-100", color: "text-blue-600" },
    { text: "The glassmorphism design and smooth animations actually make my team want to use the platform. Aesthetics matter.", name: "Elena R.", role: "Product Designer", bg: "bg-indigo-100", color: "text-indigo-600" },
    { text: "We love the end-to-end security combined with how lightweight the app feels. It's a game changer.", name: "David L.", role: "Operations Lead", bg: "bg-emerald-100", color: "text-emerald-600" }
  ];

  return (
    <section id="testimonials" className="py-24 bg-slate-900 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/50 to-slate-900"></div>
      <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
        <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-4xl md:text-5xl font-black tracking-tight mb-16">Trusted by innovators</motion.h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {reviews.map((r, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.2 }} className="bg-white/10 backdrop-blur-md border border-white/10 p-8 rounded-[2rem] text-left hover:bg-white/15 transition-colors">
              <div className="flex items-center gap-1 mb-6 text-yellow-400">
                {[1,2,3,4,5].map(s => <svg key={s} className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>)}
              </div>
              <p className="text-lg text-slate-200 mb-8">"{r.text}"</p>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg ${r.bg} ${r.color}`}>{r.name[0]}</div>
                <div>
                  <h5 className="font-bold text-white">{r.name}</h5>
                  <p className="text-sm text-slate-400">{r.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTASection({ onGetStarted }) {
  return (
    <section className="py-24 relative overflow-hidden bg-white">
      <div className="max-w-5xl mx-auto px-6 relative z-10">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="w-full bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-500 rounded-[3rem] p-12 md:p-20 text-center text-white shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
          
          <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-6 relative z-10">Join thousands of users chatting now</h2>
          <p className="text-xl text-indigo-50 mb-12 max-w-2xl mx-auto relative z-10 opacity-90">Experience the difference a modern, sleek, and highly responsive communication platform brings to your workflow.</p>
          
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => onGetStarted('signup')} className="relative z-10 bg-white text-indigo-600 font-bold px-10 py-5 rounded-full text-lg shadow-xl hover:shadow-2xl transition-all inline-flex items-center gap-2 group">
            Get Started Free
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-slate-50 border-t border-slate-200 pt-20 pb-10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-4 gap-12 mb-16">
          <div className="md:col-span-1">
            <a href="#" className="flex items-center gap-2 mb-6 text-slate-900 group">
              <div className="w-8 h-8 bg-gradient-to-tr from-indigo-600 to-cyan-500 rounded-lg flex items-center justify-center text-white shadow-md">
                <MessageSquare className="w-4 h-4" />
              </div>
              <span className="text-xl font-black tracking-tight">NexChat</span>
            </a>
            <p className="text-slate-500 text-sm leading-relaxed mb-6">Designed for modern teams. Secure, fast, and remarkably beautiful communication.</p>
            <div className="flex gap-4 text-slate-400">
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z"/></svg>
              </a>
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 00-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0020 4.77 5.07 5.07 0 0019.91 1S18.73.65 16 2.48a13.38 13.38 0 00-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 005 4.77a5.44 5.44 0 00-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 009 18.13V22"/></svg>
              </a>
              <a href="#" className="hover:text-indigo-600 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>
              </a>
            </div>
          </div>
          <div>
            <h5 className="font-bold text-slate-900 mb-4">Product</h5>
            <ul className="space-y-3 text-slate-500 text-sm">
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Features</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Security</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Pricing</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Changelog</a></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-slate-900 mb-4">Company</h5>
            <ul className="space-y-3 text-slate-500 text-sm">
              <li><a href="#" className="hover:text-indigo-600 transition-colors">About</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Contact</a></li>
            </ul>
          </div>
          <div>
            <h5 className="font-bold text-slate-900 mb-4">Legal</h5>
            <ul className="space-y-3 text-slate-500 text-sm">
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-indigo-600 transition-colors">Cookie Policy</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
          <p>© 2026 NexChat, Inc. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-indigo-600 transition-colors">Privacy</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

// --- Main Export ---
export default function LandingPage({ onGetStarted }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans cursor-default selection:bg-indigo-500/30 overflow-x-hidden">
      <Navbar onGetStarted={onGetStarted} />
      <Hero onGetStarted={onGetStarted} />
      <Features />
      <HowItWorks />
      <Demo />
      <Testimonials />
      <CTASection onGetStarted={onGetStarted} />
      <Footer />
    </div>
  );
}
