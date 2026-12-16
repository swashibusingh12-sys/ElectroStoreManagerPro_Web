import { useEffect, useState } from "react";
import Auth from "./Auth";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import Products from "./Products";
import {
  Activity, Bell, Box, BriefcaseBusiness, ChevronDown, Cloud,
  CreditCard, LayoutDashboard, Menu, Package, Search, Settings,
  ShoppingCart, Users, Wallet, BarChart3, CircleHelp, Wifi,
  WifiOff, Smartphone, Monitor, ShieldCheck, Plus, Download, Store
} from "lucide-react";

const modules = import.meta.glob("./modules/*.jsx", { eager: true });
const fileFor = {
  "Dashboard": "Dashboard",
  "Billing": "Billing",
  "Sales": "Sales",
  "Purchases": "Purchases",
  "Customers & Suppliers": "Customers",
  "Expenses & Returns": "Expenses",
  "Reports": "Reports"
};

const nav = [
  { group: "WORKSPACE", items: [
    ["Dashboard", LayoutDashboard], ["Products", Package],
    ["Billing", CreditCard], ["Sales", ShoppingCart],
    ["Purchases", Box], ["Customers & Suppliers", Users],
    ["Expenses & Returns", Wallet], ["Reports", BarChart3]
  ]},
  { group: "ADMINISTRATION", items: [
    ["User Management", ShieldCheck], ["Shop Settings", Settings],
    ["AI Assistant", CircleHelp]
  ]}
];

const stats = [
  { label: "Today's Sales", value: "₹ 0.00", note: "Connect your shop data", icon: CreditCard },
  { label: "Products", value: "0", note: "Inventory items", icon: Package },
  { label: "Low Stock", value: "0", note: "Items need attention", icon: Activity },
  { label: "Customers", value: "0", note: "Registered customers", icon: Users }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [active, setActive] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [installPrompt, setInstallPrompt] = useState(null);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const installHandler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onlineHandler = () => setOnline(true);
    const offlineHandler = () => setOnline(false);
    window.addEventListener("beforeinstallprompt", installHandler);
    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);
    return () => {
      window.removeEventListener("beforeinstallprompt", installHandler);
      window.removeEventListener("online", onlineHandler);
      window.removeEventListener("offline", offlineHandler);
    };
  }, []);

  async function installApp() {
    if (!installPrompt) {
      alert("Install option browser menu me bhi mil sakta hai.");
      return;
    }
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  async function logout() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) alert(error.message);
  }

  if (checking) {
    return <div style={{ padding: 40, textAlign: "center" }}>Loading...</div>;
  }

  if (!isSupabaseConfigured) {
    return <div style={{ padding: 40, textAlign: "center" }}>
      <h2>Supabase connection missing</h2>
      <p>Please check your .env.local configuration.</p>
    </div>;
  }

  if (!session) {
    return <Auth onLogin={setSession} />;
  }

  const isDashboard = active === "Dashboard";
  const Mod = active === "Products"
    ? Products
    : modules[`./modules/${fileFor[active]}.jsx`]?.default;
  const userName =
    session.user.user_metadata?.full_name ||
    session.user.email?.split("@")[0] ||
    "User";

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand">
        <div className="brand-mark"><Store size={22}/></div>
        <div><strong>ElectroStore</strong><small>MANAGER PRO</small></div>
        <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}>×</button>
      </div>

      <div className="shop-switch">
        <div className="shop-avatar">ES</div>
        <div><b>My Store</b><small>Demo workspace</small></div>
        <ChevronDown size={16}/>
      </div>

      {nav.map(section => <div className="nav-section" key={section.group}>
        <p>{section.group}</p>
        {section.items.map(([label, Icon]) => <button
          key={label}
          className={`nav-link ${active === label ? "selected" : ""}`}
          onClick={() => {setActive(label);setMobileOpen(false);}}
        >
          <Icon size={18}/><span>{label}</span>
        </button>)}
      </div>)}

      <div className="sidebar-bottom">
        <div className="help-card">
          <CircleHelp size={18}/><b>Need help?</b>
          <small>Setup guide and support</small>
        </div>
        <div className="profile">
          <div className="profile-avatar">
            {userName.slice(0, 2).toUpperCase()}
          </div>
          <div><b>{userName}</b><small>{session.user.email}</small></div>
          <button className="icon-btn" onClick={logout} title="Logout">↪</button>
        </div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar">
        <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)}><Menu/></button>
        <div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div>
        <div className="top-actions">
          <div className={`connection ${online ? "online" : "offline"}`}>
            {online ? <Wifi size={15}/> : <WifiOff size={15}/>}
            <span>{online ? "Browser online" : "Offline"}</span>
          </div>
          <button className="install-btn" onClick={installApp}><Download size={16}/> Install App</button>
          <button className="icon-btn notification"><Bell size={18}/><i/></button>
        </div>
      </header>

      <div className="page-content">
        <div className="welcome-row">
          <div>
            <div className="eyebrow">STORE MANAGEMENT WORKSPACE</div>
            <h1>{isDashboard ? `Good day, ${userName}` : active}</h1>
            <p>{isDashboard ? "Here's an overview of your store." : `${active} workspace`}</p>
          </div>
          <button className="primary-btn" onClick={() => setActive("Shop Settings")}>
            <Plus size={17}/> Set up your shop
          </button>
        </div>

        {!Mod && <div className="stats-grid">
          {stats.map(({label,value,note,icon:Icon}) => <div className="stat-card" key={label}>
            <div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={18}/></div></div>
            <strong>{value}</strong><small>{note}</small>
          </div>)}
        </div>}

        {Mod ? <Mod /> : isDashboard ? <>
          <div className="content-grid">
            <section className="panel sales-panel">
              <div className="panel-head">
                <div><h2>Sales overview</h2><p>Sales performance will appear after cloud setup.</p></div>
                <button className="period-btn">Last 7 days <ChevronDown size={14}/></button>
              </div>
              <div className="empty-chart">
                <div className="chart-icon"><BarChart3 size={28}/></div>
                <b>No sales data yet</b>
                <span>Connect your store and start recording sales.</span>
              </div>
            </section>
            <section className="panel setup-panel">
              <div className="panel-head"><div><h2>Getting started</h2><p>Complete these setup steps</p></div><span className="step-count">0/4</span></div>
              {[
                ["Create your cloud project","Set up Supabase database",Cloud],
                ["Configure your store","Add name, address and GST details",Store],
                ["Invite your team","Create Manager and Employee logins",Users],
                ["Add your products","Start building your inventory",Package]
              ].map(([title,desc,Icon],i)=><div className="setup-step" key={title}>
                <div className="step-icon"><Icon size={17}/></div>
                <div><b>{title}</b><small>{desc}</small></div>
                <span>{i+1}</span>
              </div>)}
            </section>
          </div>
          <section className="platform-panel">
            <div><h2>Use ElectroStore anywhere</h2><p>One workspace designed for desktop, tablet and mobile.</p></div>
            <div className="platforms">
              <span><Monitor size={18}/> Desktop</span>
              <span><Smartphone size={18}/> Mobile</span>
              <span><Cloud size={18}/> Cloud sync</span>
            </div>
          </section>
        </> : <section className="panel module-panel">
          <div className="module-icon"><BriefcaseBusiness size={25}/></div>
          <h2>{active}</h2>
          <p>This module is included in the project navigation. Its live data, forms, permissions and cloud operations will be implemented in the next development stages.</p>
          <div className="module-search">
            <Search size={17}/>
            <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${active.toLowerCase()}`}/>
          </div>
          <div className="module-placeholder">
            <b>Module not connected yet</b>
            <span>Live business data and permissions will be implemented in the next stage.</span>
          </div>
        </section>}

        <footer>
          <span>© 2026 ElectroStore Manager Pro</span>
          <span>Web foundation · Version 1.0.0</span>
        </footer>
      </div>
    </main>
  </div>;
}
