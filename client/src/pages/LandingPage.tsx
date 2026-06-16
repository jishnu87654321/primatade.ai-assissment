import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, ShieldCheck, ClipboardList, Activity, Lock } from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Intersection Observer for scroll animations
    const observerOptions = {
      root: null,
      rootMargin: "0px",
      threshold: 0.1,
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);

    const elements = document.querySelectorAll(".reveal-up");
    elements.forEach((el) => observer.observe(el));

    // Trigger initial visible elements
    const timer = setTimeout(() => {
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight) {
          el.classList.add("is-visible");
        }
      });
    }, 100);

    return () => {
      clearTimeout(timer);
      elements.forEach((el) => observer.unobserve(el));
    };
  }, []);

  return (
    <div className="landing-page min-h-screen text-on-surface antialiased font-body-md overflow-x-hidden">
      {/* TopNavBar */}
      <nav className="fixed top-0 w-full h-[60px] bg-void/80 backdrop-blur-md flex justify-between items-center px-6 md:px-12 z-[100] border-b border-dim flat transition-all duration-200">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-display-lg text-xl font-bold tracking-tighter text-on-surface hover:text-accent-neon transition-colors">
            TraderOS
          </Link>
          <div className="hidden md:flex gap-4">
            <a className="text-on-surface-variant hover:text-on-surface transition-colors font-body-md text-sm px-2 py-1" href="#features">Features</a>
            <a className="text-on-surface-variant hover:text-on-surface transition-colors font-body-md text-sm px-2 py-1" href="#security">Security</a>
            <a className="text-on-surface-variant hover:text-on-surface transition-colors font-body-md text-sm px-2 py-1" href="#journey">Journey</a>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/dashboard")} 
            className="bg-transparent border border-dim text-on-surface hover:border-active hover:bg-elevated px-4 py-1.5 rounded transition-all duration-200 font-body-md text-sm cursor-pointer"
          >
            Connect Wallet
          </button>
        </div>
      </nav>

      <main className="pt-[60px]">
        {/* Hero Section */}
        <section className="relative w-full min-h-[85vh] flex items-center py-12 overflow-hidden">
          <div className="absolute inset-0 z-0">
            <img 
              alt="Workspace" 
              className="w-full h-full object-cover object-center" 
              src="/assets/hero_bg.png"
            />
          </div>
          <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10 w-full">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Left Column */}
              <div className="md:col-span-7 reveal-up">
                <h1 className="font-display-lg text-3xl md:text-5xl text-void mb-6 leading-tight font-extrabold tracking-tight">
                  Trade Smarter. <br className="hidden md:block"/>Win More. <span className="text-emerald-600">In Real-Time.</span>
                </h1>
                <p className="font-body-lg text-lg text-slate-800 mb-8 max-w-2xl leading-relaxed">
                  High-frequency crypto trading infrastructure built for precision. Execute trades with surgical accuracy on our ultra-low latency terminal.
                </p>
                <div className="flex flex-wrap gap-4 mb-12">
                  <button 
                    onClick={() => setLocation("/dashboard")} 
                    className="bg-accent-neon text-void px-8 py-3 rounded font-body-md font-semibold hover:shadow-[0_0_20px_0_rgba(0,229,160,0.3)] transition-all duration-200 cursor-pointer"
                  >
                    Start Trading Now
                  </button>
                  <a 
                    href="#features" 
                    className="bg-elevated border border-dim text-on-surface px-8 py-3 rounded font-body-md hover:border-active hover:bg-dim transition-all duration-200 flex items-center gap-2"
                  >
                    View Features <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
                {/* Live Stats Row */}
                <div className="flex flex-wrap gap-8 pt-6 border-t border-slate-300 font-mono-data text-sm">
                  <div>
                    <div className="text-slate-600 text-[10px] tracking-widest mb-1 uppercase">24h Vol</div>
                    <div className="text-void text-2xl font-bold font-display-lg">$2.4B+</div>
                  </div>
                  <div>
                    <div className="text-slate-600 text-[10px] tracking-widest mb-1 uppercase">Latency</div>
                    <div className="text-emerald-600 text-2xl font-bold font-display-lg">&lt; 5ms</div>
                  </div>
                  <div>
                    <div className="text-slate-600 text-[10px] tracking-widest mb-1 uppercase">Uptime</div>
                    <div className="text-void text-2xl font-bold font-display-lg">99.99%</div>
                  </div>
                </div>
              </div>
              {/* Right Column (3D Tilt Card) */}
              <div className="md:col-span-5 perspective-container hidden md:block reveal-up delay-2">
                <div className="tilt-card bg-elevated border border-dim rounded-lg p-6 neon-glow relative overflow-hidden backdrop-blur-xl bg-opacity-90">
                  <div className="absolute inset-0 bg-gradient-to-br from-void/50 to-elevated opacity-50 -z-10"></div>
                  <div className="flex justify-between items-center mb-6 pb-4 border-b border-dim">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-500 font-bold">B</div>
                      <div>
                        <div className="font-body-md text-sm font-semibold text-on-surface">BTC/USDT</div>
                        <div className="font-mono-label text-[10px] text-on-surface-variant">Perpetual</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-data text-sm text-accent-neon">64,231.50</div>
                      <div className="font-mono-label text-[10px] text-accent-neon">+2.4%</div>
                    </div>
                  </div>
                  {/* Animated Chart Area */}
                  <div className="h-32 w-full mb-6 relative">
                    <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 30">
                      <defs>
                        <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#00E5A0" stopOpacity="0.2"></stop>
                          <stop offset="100%" stopColor="#00E5A0" stopOpacity="0"></stop>
                        </linearGradient>
                      </defs>
                      <path d="M0,30 L0,20 Q10,15 20,25 T40,10 T60,18 T80,5 T100,2 L100,30 Z" fill="url(#chartGradient)"></path>
                      <path className="chart-line" d="M0,20 Q10,15 20,25 T40,10 T60,18 T80,5 T100,2" fill="none" stroke="#00E5A0" strokeLinecap="round" strokeWidth="0.5"></path>
                    </svg>
                  </div>
                  {/* Mini Order Book */}
                  <div className="grid grid-cols-2 gap-4 font-mono-data text-[10px]">
                    <div>
                      <div className="text-on-surface-variant mb-2">Asks</div>
                      <div className="flex justify-between text-red-400 mb-1"><span>64,232.00</span><span>1.24</span></div>
                      <div className="flex justify-between text-red-400 mb-1"><span>64,231.80</span><span>0.85</span></div>
                      <div className="flex justify-between text-red-400"><span>64,231.60</span><span>3.42</span></div>
                    </div>
                    <div>
                      <div className="text-on-surface-variant mb-2">Bids</div>
                      <div className="flex justify-between text-accent-neon mb-1"><span>64,231.40</span><span>2.10</span></div>
                      <div className="flex justify-between text-accent-neon mb-1"><span>64,231.20</span><span>0.55</span></div>
                      <div className="flex justify-between text-accent-neon"><span>64,231.00</span><span>5.00</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Ticker Strip */}
        <div className="w-full bg-void border-y border-dim py-4 overflow-hidden font-mono-data text-xs reveal-up z-10 relative">
          <div className="marquee-container">
            <div className="marquee-content">
              <div className="flex items-center gap-2"><span className="text-on-surface">BTC</span> <span className="text-accent-neon">64,231.50 (+2.4%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">ETH</span> <span className="text-accent-neon">3,450.20 (+1.8%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">SOL</span> <span className="text-red-400">142.60 (-0.5%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">BNB</span> <span className="text-accent-neon">580.10 (+0.9%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">DOGE</span> <span className="text-accent-neon">0.152 (+4.2%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">XRP</span> <span className="text-red-400">0.58 (-1.1%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">ADA</span> <span className="text-accent-neon">0.45 (+0.2%)</span></div>
              {/* Duplicate loop */}
              <div className="flex items-center gap-2"><span className="text-on-surface">BTC</span> <span className="text-accent-neon">64,231.50 (+2.4%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">ETH</span> <span className="text-accent-neon">3,450.20 (+1.8%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">SOL</span> <span className="text-red-400">142.60 (-0.5%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">BNB</span> <span className="text-accent-neon">580.10 (+0.9%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">DOGE</span> <span className="text-accent-neon">0.152 (+4.2%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">XRP</span> <span className="text-red-400">0.58 (-1.1%)</span></div>
              <div className="flex items-center gap-2"><span className="text-on-surface">ADA</span> <span className="text-accent-neon">0.45 (+0.2%)</span></div>
            </div>
          </div>
        </div>

        {/* Platform Intelligence Section */}
        <section id="features" className="py-24 px-6 md:px-12 max-w-7xl mx-auto scroll-mt-16">
          <div className="text-center mb-16 reveal-up">
            <h2 className="font-display-lg text-3xl md:text-4xl text-on-surface mb-4 font-bold">Platform <span className="text-accent-neon">Intelligence</span></h2>
            <p className="font-body-lg text-base text-on-surface-variant max-w-2xl mx-auto">Built for the demands of modern trading, providing unparalleled speed, insight, and control.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="relative overflow-hidden bg-elevated border border-dim rounded-lg p-10 reveal-up delay-1 hover:border-active transition-all duration-300 group min-h-[360px] flex flex-col justify-end">
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-30 group-hover:scale-105 group-hover:opacity-45 transition-all duration-500 z-0" 
                style={{ backgroundImage: "url('/assets/algo_execution.png')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-void via-void/80 to-transparent z-10" />
              <div className="relative z-20">
                <h3 className="font-display-lg text-xl font-bold text-on-surface mb-3">Algorithmic Execution</h3>
                <p className="font-body-md text-sm text-on-surface-variant leading-relaxed min-h-[60px]">Low-latency smart routing minimizes slippage and maximizes fill rates across fragmented order books.</p>
              </div>
            </div>
            {/* Card 2 */}
            <div className="relative overflow-hidden bg-elevated border border-dim rounded-lg p-10 reveal-up delay-2 hover:border-active transition-all duration-300 group min-h-[360px] flex flex-col justify-end">
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-30 group-hover:scale-105 group-hover:opacity-45 transition-all duration-500 z-0" 
                style={{ backgroundImage: "url('/assets/risk_management.png')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-void via-void/80 to-transparent z-10" />
              <div className="relative z-20">
                <h3 className="font-display-lg text-xl font-bold text-on-surface mb-3">Risk Management</h3>
                <p className="font-body-md text-sm text-on-surface-variant leading-relaxed min-h-[60px]">Real-time margin calculations, exposure monitoring, and automated liquidation prevention alerts.</p>
              </div>
            </div>
            {/* Card 3 */}
            <div className="relative overflow-hidden bg-elevated border border-dim rounded-lg p-10 reveal-up delay-3 hover:border-active transition-all duration-300 group min-h-[360px] flex flex-col justify-end">
              <div 
                className="absolute inset-0 bg-cover bg-center opacity-30 group-hover:scale-105 group-hover:opacity-45 transition-all duration-500 z-0" 
                style={{ backgroundImage: "url('/assets/multi_exchange_hub.png')" }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-void via-void/80 to-transparent z-10" />
              <div className="relative z-20">
                <h3 className="font-display-lg text-xl font-bold text-on-surface mb-3">Multi-Exchange Hub</h3>
                <p className="font-body-md text-sm text-on-surface-variant leading-relaxed min-h-[60px]">Access unified liquidity from top centralized and decentralized exchanges through a single API connection.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Institutional Security Section */}
        <section id="security" className="py-24 bg-elevated border-y border-dim relative overflow-hidden scroll-mt-16">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-accent-neon/5 via-void to-void pointer-events-none"></div>
          <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="reveal-up">
                <h2 className="font-display-lg text-3xl md:text-4xl text-on-surface mb-6 font-bold">Institutional Grade <span className="text-accent-neon">Security</span></h2>
                <p className="font-body-lg text-base text-on-surface-variant mb-8 leading-relaxed">We employ bank-level security protocols to ensure your funds and trading data remain compromised. Trust is our foundational layer.</p>
                <ul className="space-y-6">
                  <li className="flex items-start gap-4">
                    <ShieldCheck className="w-6 h-6 text-accent-neon mt-1 flex-shrink-0" />
                    <div>
                      <h4 className="font-body-md font-semibold text-on-surface mb-1">MPC Technology</h4>
                      <p className="font-body-md text-on-surface-variant text-sm leading-relaxed">Multi-party computation ensures private keys are never exposed or held in a single location.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-4">
                    <ClipboardList className="w-6 h-6 text-accent-neon mt-1 flex-shrink-0" />
                    <div>
                      <h4 className="font-body-md font-semibold text-on-surface mb-1">Audit Logs</h4>
                      <p className="font-body-md text-on-surface-variant text-sm leading-relaxed">Transparent, immutable, and cryptographically verifiable trade histories for complete accountability.</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-4">
                    <Activity className="w-6 h-6 text-accent-neon mt-1 flex-shrink-0" />
                    <div>
                      <h4 className="font-body-md font-semibold text-on-surface mb-1">24/7 Monitoring</h4>
                      <p className="font-body-md text-on-surface-variant text-sm leading-relaxed">Automated threat detection systems constantly scan for anomalous behavior and potential vulnerabilities.</p>
                    </div>
                  </li>
                </ul>
              </div>
              <div className="reveal-up delay-2 relative h-[400px] border border-dim rounded-lg bg-void/50 backdrop-blur overflow-hidden flex items-center justify-center">
                <div className="absolute inset-0 bg-gradient-to-br from-accent-neon/10 to-transparent"></div>
                {/* Abstract Security Graphic */}
                <div className="relative w-64 h-64 flex items-center justify-center">
                  <div className="absolute inset-0 border-2 border-dim rounded-full animate-[spin_60s_linear_infinite]"></div>
                  <div className="absolute inset-4 border border-dashed border-on-surface-variant rounded-full animate-[spin_40s_linear_infinite_reverse]"></div>
                  <div className="absolute inset-12 border-2 border-accent-neon/30 rounded-full animate-[spin_30s_linear_infinite_reverse]"></div>
                  <div className="animate-[spin_20s_linear_infinite] relative z-10 flex items-center justify-center">
                    <Lock className="w-16 h-16 text-accent-neon animate-pulse" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The Trader Journey */}
        <section id="journey" className="py-24 px-6 md:px-12 max-w-7xl mx-auto scroll-mt-16">
          <div className="text-center mb-16 reveal-up">
            <h2 className="font-display-lg text-3xl md:text-4xl text-on-surface mb-4 font-bold">The <span className="text-accent-neon">Trader Journey</span></h2>
            <p className="font-body-lg text-base text-on-surface-variant max-w-2xl mx-auto">From setup to execution in minutes. Streamlined workflow for maximum efficiency.</p>
          </div>
          <div className="relative">
            {/* Connecting Line */}
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-[2px] border-t-2 border-dashed border-dim -translate-y-1/2 z-0"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative z-10">
              {/* Step 1 */}
              <div className="text-center reveal-up bg-void py-6">
                <div className="w-16 h-16 rounded-full bg-elevated border-2 border-dim flex items-center justify-center mx-auto mb-6 text-lg font-mono-data font-bold text-on-surface">01</div>
                <h3 className="font-display-lg text-md font-bold text-on-surface mb-2">Connect</h3>
                <p className="font-body-md text-xs text-on-surface-variant leading-relaxed px-4">Securely link your wallets and exchange accounts via API.</p>
              </div>
              {/* Step 2 */}
              <div className="text-center reveal-up delay-1 bg-void py-6">
                <div className="w-16 h-16 rounded-full bg-elevated border-2 border-dim flex items-center justify-center mx-auto mb-6 text-lg font-mono-data font-bold text-on-surface">02</div>
                <h3 className="font-display-lg text-md font-bold text-on-surface mb-2">Configure</h3>
                <p className="font-body-md text-xs text-on-surface-variant leading-relaxed px-4">Set risk parameters, leverage limits, and alert thresholds.</p>
              </div>
              {/* Step 3 */}
              <div className="text-center reveal-up delay-2 bg-void py-6">
                <div className="w-16 h-16 rounded-full bg-elevated border-2 border-dim flex items-center justify-center mx-auto mb-6 text-lg font-mono-data font-bold text-on-surface">03</div>
                <h3 className="font-display-lg text-md font-bold text-on-surface mb-2">Analyze</h3>
                <p className="font-body-md text-xs text-on-surface-variant leading-relaxed px-4">Utilize advanced charting and real-time order book flow.</p>
              </div>
              {/* Step 4 */}
              <div className="text-center reveal-up delay-3 bg-void py-6">
                <div className="w-16 h-16 rounded-full bg-accent-neon/10 border-2 border-accent-neon flex items-center justify-center mx-auto mb-6 text-lg font-mono-data font-bold text-accent-neon shadow-[0_0_15px_0_rgba(0,229,160,0.2)]">04</div>
                <h3 className="font-display-lg text-md font-bold text-on-surface mb-2">Execute</h3>
                <p className="font-body-md text-xs text-on-surface-variant leading-relaxed px-4">Deploy trades with sub-millisecond latency.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-12 bg-surface-container-lowest border-t border-outline-variant flat">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 px-6 md:px-12 max-w-7xl mx-auto opacity-80 hover:opacity-100 transition-opacity">
          <div className="col-span-1">
            <div className="font-display-lg text-lg font-bold text-on-surface mb-4">TraderOS</div>
            <p className="font-mono-label text-[10px] text-on-surface-variant">© 2024 TraderOS. Engineered for Precision.</p>
          </div>
          <div className="col-span-1 md:col-span-3 flex flex-wrap gap-6 md:justify-end items-start font-mono-label text-xs">
            <a className="text-on-surface-variant hover:text-accent-neon transition-colors" href="https://twitter.com">Twitter</a>
            <a className="text-on-surface-variant hover:text-accent-neon transition-colors" href="https://github.com">Github</a>
            <a className="text-on-surface-variant hover:text-accent-neon transition-colors" href="https://discord.com">Discord</a>
            <a className="text-on-surface-variant hover:text-accent-neon transition-colors" href="#terms">Terms</a>
            <a className="text-on-surface-variant hover:text-accent-neon transition-colors" href="#privacy">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
