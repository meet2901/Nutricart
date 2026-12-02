import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Leaf,
  ShoppingCart,
  Sparkles,
  PackageCheck,
  ClipboardList,
  ShieldCheck,
  Store,
  LogOut,
  LogIn,
  Menu,
  X,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { getPantryItems } from '../services/apiService.js';

export default function Navbar() {
  const { user, loading, isAdmin, demoLogin, logout, switchRole } = useAuth();
  const { totalItemsCount, totalAmount, totalProteinGrams, openDrawer } = useCart();
  const [criticalCount, setCriticalCount] = useState(0);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;

    const refreshCriticalCount = async () => {
      if (!user || isAdmin) {
        if (active) setCriticalCount(0);
        return;
      }
      try {
        const res = await getPantryItems();
        if (active) {
          const count =
            res?.summary?.criticalCount ??
            res?.criticalCount ??
            (res?.items || []).filter((item) => item.statusTier === 'critical').length;
          setCriticalCount(count);
        }
      } catch {
        if (active) setCriticalCount(0);
      }
    };

    refreshCriticalCount();

    const handlePantryEvent = () => {
      refreshCriticalCount();
    };
    window.addEventListener('nutricart:pantry-updated', handlePantryEvent);
    window.addEventListener('nutricart:data-updated', handlePantryEvent);

    return () => {
      active = false;
      window.removeEventListener('nutricart:pantry-updated', handlePantryEvent);
      window.removeEventListener('nutricart:data-updated', handlePantryEvent);
    };
  }, [user?._id, isAdmin, location.pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSwitchRole = async () => {
    setSwitchingRole(true);
    try {
      const nextUser = await switchRole();
      navigate(nextUser.role === 'admin' ? '/admin' : '/');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleQuickDemo = async (role) => {
    setDemoLoading(role);
    try {
      await demoLogin(role);
      navigate(role === 'admin' ? '/admin' : '/');
    } finally {
      setDemoLoading(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/', label: 'Storefront', icon: Store },
    { to: '/ai-planner', label: 'AI Meal-to-Cart', icon: Sparkles },
    { to: '/pantry', label: 'Predictive Pantry', icon: PackageCheck, badge: criticalCount },
    { to: '/orders', label: 'My Orders', icon: ClipboardList },
  ];

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40">
      {/* Quick-Launch Demo Bar when logged out */}
      {!loading && !user && (
        <div className="bg-emerald-950 text-emerald-50 border-b border-emerald-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-emerald-200 font-medium">
              Recruiter Quick-Launch: Try NutriCart AI with pre-seeded pantry &amp; order history
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('shopper')}
                disabled={demoLoading !== null}
                className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors disabled:opacity-60"
              >
                {demoLoading === 'shopper' ? 'Launching...' : 'Demo Shopper'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('admin')}
                disabled={demoLoading !== null}
                className="px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-semibold transition-colors disabled:opacity-60"
              >
                {demoLoading === 'admin' ? 'Launching...' : 'Demo Admin'}
              </button>
              <Link
                to="/login"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-emerald-200 hover:text-white hover:bg-emerald-900 font-medium transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                Login
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Navigation Bar */}
      <nav className="bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Leaf className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="text-lg font-bold tracking-tight text-slate-900">
                NutriCart <span className="text-emerald-600">AI</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Smart Macro Grocery
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map(({ to, label, icon: Icon, badge }) => (
              <NavLink key={to} to={to} end={to === '/'} className={navLinkClass}>
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    title={`${badge} critical pantry items`}
                    className="ml-0.5 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold"
                  >
                    {badge}
                  </span>
                )}
              </NavLink>
            ))}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* 1-Click Role Toggle Pill */}
            <button
              type="button"
              onClick={handleSwitchRole}
              disabled={switchingRole}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                isAdmin
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
              } disabled:opacity-60`}
            >
              {isAdmin ? <Store className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              <span>
                {switchingRole
                  ? 'Switching...'
                  : isAdmin
                    ? 'Switch to Shopper View'
                    : 'Switch to Admin View'}
              </span>
            </button>

            {/* Cart Trigger Button */}
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 transition-colors"
            >
              <div className="relative">
                <ShoppingCart className="h-4 w-4 text-emerald-700" />
                {totalItemsCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {totalItemsCount}
                  </span>
                )}
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-bold text-slate-900">₹{totalAmount}</div>
                <div className="text-[10px] font-medium text-emerald-700">
                  {totalProteinGrams}g protein
                </div>
              </div>
            </button>

            {/* User Session Badge / Logout */}
            {user ? (
              <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-lg">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="max-w-[100px] truncate">{user.name}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            <div className="grid grid-cols-1 gap-1">
              {navLinks.map(({ to, label, icon: Icon, badge }) => (
                <NavLink key={to} to={to} end={to === '/'} className={navLinkClass}>
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {typeof badge === 'number' && badge > 0 && (
                    <span className="ml-auto inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold">
                      {badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleSwitchRole}
                disabled={switchingRole}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  isAdmin
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-900 text-white border-slate-900'
                }`}
              >
                {isAdmin ? <Store className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                <span>
                  {isAdmin ? 'Switch to Shopper View' : 'Switch to Admin View'}
                </span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out ({user.name})</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Login / Register</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
