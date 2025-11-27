import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';

const adminMenus = [
  { path: '/admin/users', label: 'Quản lý người dùng' },
  { path: '/admin/buses', label: 'Quản lý xe & tài xế' },
  { path: '/admin/promotions', label: 'Quản lý khuyến mãi' },
  { path: '/admin/routes', label: 'Quản lý tuyến & giá vé' },
  { path: '/admin/bookings', label: 'Đặt vé & hủy vé' },
  { path: '/admin/payments', label: 'Thanh toán & hóa đơn' },
  { path: '/admin/notifications', label: 'Thông báo cho khách' },
  { path: '/admin/reports', label: 'Báo cáo & thống kê' },
];

export default function AdminLayout() {
  const location = useLocation();

  const iconFor = (path, active) => {
    const stroke = active ? 'currentColor' : 'white'
    const common = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' }
    switch (path) {
      case '/admin/users':
        return (
          <svg {...common}>
            <path d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5z" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 21c0-3 4-5 9-5s9 2 9 5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case '/admin/buses':
        return (
          <svg {...common}>
            <rect x="2" y="7" width="20" height="10" rx="2" stroke={stroke} strokeWidth="1.4" />
            <circle cx="7" cy="18" r="1" fill={stroke} />
            <circle cx="17" cy="18" r="1" fill={stroke} />
          </svg>
        )
      case '/admin/promotions':
        return (
          <svg {...common}>
            <path d="M21 11l-8 8a2 2 0 0 1-2.8 0L3 11V3h8l2-2h0l8 8v2z" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
            <circle cx="7.5" cy="7.5" r="1.5" fill={stroke} />
          </svg>
        )
      case '/admin/routes':
        return (
          <svg {...common}>
            <path d="M3 6h18" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M6 3v6" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M18 15v6" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M6 15c2-2 6-2 8 0" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case '/admin/bookings':
        return (
          <svg {...common}>
            <path d="M3 7h18" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
            <rect x="3" y="7" width="18" height="12" rx="2" stroke={stroke} strokeWidth="1" />
            <path d="M16 3v4" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )
      case '/admin/payments':
        return (
          <svg {...common}>
            <rect x="2" y="7" width="20" height="12" rx="2" stroke={stroke} strokeWidth="1.4" />
            <path d="M2 11h20" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="8" cy="15" r="1" fill={stroke} />
          </svg>
        )
      case '/admin/notifications':
        return (
          <svg {...common}>
            <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11a6 6 0 0 0-5-5.917V4a1 1 0 1 0-2 0v1.083A6 6 0 0 0 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      case '/admin/reports':
        return (
          <svg {...common}>
            <path d="M3 3v18h18" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M7 14v-4" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M12 14v-7" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M17 14v-2" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        )
      default:
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth="1.2" />
          </svg>
        )
    }
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-blue-600 to-blue-500 text-white rounded-r-3xl shadow-2xl p-6 flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
            {/* simple hexagon/logo */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z" stroke="white" strokeWidth="1.2" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <div className="text-lg font-semibold">Dashboard <span className="text-xs font-normal opacity-80"></span></div>
            <div className="text-xs opacity-80">Admin</div>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          {adminMenus.map(menu => {
            const active = location.pathname.startsWith(menu.path)
            return (
              <Link
                key={menu.path}
                to={menu.path}
                className={`flex items-center gap-3 pr-3 pl-2 py-3 rounded-full transition-all text-sm font-medium ${active ? 'bg-white text-blue-600 shadow-md' : 'text-white/90 hover:bg-white/10'}`}
              >
                <span className={`w-8 h-8 rounded-md flex items-center justify-center ${active ? 'bg-blue-100 text-blue-600' : 'bg-white/10 text-white/80'}`}>
                  {iconFor(menu.path, active)}
                </span>
                <span className="truncate">{menu.label}</span>
                {active && (
                  <span className="ml-auto inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </aside>
      {/* Main Content */}
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  )
}
