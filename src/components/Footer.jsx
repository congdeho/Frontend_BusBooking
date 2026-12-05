import React from 'react';
import { Link } from 'react-router-dom';
import { BusFront, Facebook, Headphones, Instagram, Mail, MapPin } from 'lucide-react';

const Footer = () => (
  <footer className="mt-auto bg-slate-950 text-white">
    <div className="page-shell py-12 sm:py-14">
      <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2 lg:max-w-md">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-600"><BusFront size={22} /></span>
            <span className="text-xl font-extrabold">Bus<span className="text-primary-400">Booking</span></span>
          </Link>
          <p className="mt-5 text-sm leading-6 text-slate-400">
            Nền tảng đặt vé xe khách nhanh chóng, minh bạch và an toàn. Đồng hành cùng bạn trên mọi hành trình.
          </p>
          <div className="mt-5 flex gap-2">
            <a href="#" aria-label="Facebook" className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-slate-400 transition hover:bg-primary-600 hover:text-white"><Facebook size={18} /></a>
            <a href="#" aria-label="Instagram" className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-slate-400 transition hover:bg-primary-600 hover:text-white"><Instagram size={18} /></a>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">Khám phá</h3>
          <ul className="mt-5 space-y-3 text-sm text-slate-400">
            <li><Link to="/" className="hover:text-white">Tìm chuyến xe</Link></li>
            <li><Link to="/routes" className="hover:text-white">Tuyến đường</Link></li>
            <li><Link to="/my-bookings" className="hover:text-white">Vé của tôi</Link></li>
            <li><Link to="/profile" className="hover:text-white">Tài khoản</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">Liên hệ hỗ trợ</h3>
          <ul className="mt-5 space-y-4 text-sm text-slate-400">
            <li><a href="tel:19000000" className="flex items-start gap-3 hover:text-white"><Headphones size={18} className="mt-0.5 text-primary-400" /><span>1900 0000<br /><small className="text-slate-500">Hỗ trợ 24/7</small></span></a></li>
            <li><a href="mailto:support@busbooking.com" className="flex items-center gap-3 hover:text-white"><Mail size={18} className="text-primary-400" />support@busbooking.com</a></li>
            <li className="flex items-start gap-3"><MapPin size={18} className="mt-0.5 flex-none text-primary-400" /><span>TP. Hồ Chí Minh, Việt Nam</span></li>
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} BusBooking. Mọi quyền được bảo lưu.</p>
        <p>Đặt vé an tâm · Hành trình trọn vẹn</p>
      </div>
    </div>
  </footer>
);

export default Footer;
