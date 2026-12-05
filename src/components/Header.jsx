import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BusFront, ChevronDown, CircleUserRound, Headphones, Menu, TicketCheck, X,
} from 'lucide-react';
import { getCurrentUser, logout } from '../services/authService';

const navItems = [
  { to: '/', label: 'Trang chủ' },
  { to: '/routes', label: 'Tuyến đường' },
  { to: '/my-bookings', label: 'Vé của tôi', icon: TicketCheck },
];

const Header = () => {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    setUser(getCurrentUser());
    const handleAuthChange = () => setUser(getCurrentUser());
    const closeAccount = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false);
    };
    const closeWithEscape = (event) => {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('authChanged', handleAuthChange);
    document.addEventListener('mousedown', closeAccount);
    document.addEventListener('keydown', closeWithEscape);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('authChanged', handleAuthChange);
      document.removeEventListener('mousedown', closeAccount);
      document.removeEventListener('keydown', closeWithEscape);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  const isActive = (to) => to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
  const handleLogout = () => {
    setAccountOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-lg">
      <div className="hidden border-b border-slate-100 bg-slate-50/80 md:block">
        <div className="page-shell flex h-9 items-center justify-between text-xs text-slate-600">
          <span>Đặt vé nhanh · Giá minh bạch · Hỗ trợ tận tâm</span>
          <a href="tel:19000000" className="flex items-center gap-1.5 font-medium hover:text-primary-700">
            <Headphones size={14} /> Hỗ trợ 24/7: 1900 0000
          </a>
        </div>
      </div>

      <div className="page-shell flex h-16 items-center justify-between lg:h-[72px]">
        <Link to="/" className="group flex items-center gap-2.5" aria-label="BusBooking - Trang chủ">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600 text-white shadow-sm transition group-hover:-rotate-3 group-hover:bg-primary-700">
            <BusFront size={23} strokeWidth={2.2} />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Bus<span className="text-primary-600">Booking</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={`flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${isActive(to) ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
              {Icon && <Icon size={17} />}{label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {!user ? (
            <>
              <Link to="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Đăng nhập</Link>
              <Link to="/register" className="btn-primary min-h-10 px-4 py-2 text-sm">Đăng ký</Link>
            </>
          ) : (
            <div className="relative" ref={accountRef}>
              <button type="button" className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50" onClick={() => setAccountOpen((current) => !current)} aria-haspopup="menu" aria-expanded={accountOpen}>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-primary-100 text-primary-700"><CircleUserRound size={19} /></span>
                <span className="max-w-28 truncate">{user.fullName || 'Tài khoản'}</span>
                <ChevronDown size={16} className={`transition ${accountOpen ? 'rotate-180' : ''}`} />
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-lift" role="menu">
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-slate-900">{user.fullName || 'Người dùng'}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <Link to="/profile" className="mt-1 block rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50" role="menuitem">Thông tin tài khoản</Link>
                  <Link to="/my-bookings" className="block rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50" role="menuitem">Vé của tôi</Link>
                  <button onClick={handleLogout} className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50" role="menuitem">Đăng xuất</button>
                </div>
              )}
            </div>
          )}
        </div>

        <button type="button" className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 text-slate-700 md:hidden" onClick={() => setMobileOpen((current) => !current)} aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'} aria-expanded={mobileOpen}>
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 pb-5 pt-3 shadow-soft md:hidden">
          <nav className="space-y-1" aria-label="Điều hướng mobile">
            {navItems.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className={`flex items-center gap-3 rounded-xl px-4 py-3 font-semibold ${isActive(to) ? 'bg-primary-50 text-primary-700' : 'text-slate-700'}`}>
                {Icon && <Icon size={19} />}{label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <><Link to="/profile" className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700">Tài khoản</Link><button onClick={handleLogout} className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">Đăng xuất</button></>
            ) : (
              <><Link to="/login" className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700">Đăng nhập</Link><Link to="/register" className="rounded-xl bg-primary-600 px-4 py-3 text-center text-sm font-semibold text-white">Đăng ký</Link></>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
