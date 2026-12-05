import React from 'react';
import { getDisplayedPrice, formatVnd } from '../utils/pricing';
import { useLocation, useNavigate } from 'react-router-dom';
import { updateProfile } from '../services/authService';
import { ArrowLeft, ArrowRight, BusFront, CalendarDays, CheckCircle2, Clock3, Mail, MapPin, Phone, ShieldCheck, TicketCheck, UserRound, X } from 'lucide-react';

const BookingConfirm = () => {

  const location = useLocation();
  const navigate = useNavigate();

  // Khai báo các biến sau hook
  const schedule = location.state?.schedule;
  const selectedSeats = location.state?.selectedSeats || [];
  const contact = location.state?.contact || {};
  const extras = location.state?.extras || [
    { name: 'Xe số 110cc', price: 120000, count: 0, image: '/motorbike-110cc.png' },
    { name: 'Xe tay ga 125cc', price: 150000, count: 0, image: '/motorbike-125cc.png' }
  ];
  // Lấy thông tin user từ localStorage
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || {};
    } catch {
      return {};
    }
  })();
  const [name, setName] = React.useState(contact.name || user.fullName || '');
  const [phone, setPhone] = React.useState(contact.phone || user.phone || '');
  const [email, setEmail] = React.useState(contact.email || user.email || '');
  const [errors, setErrors] = React.useState({});
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Nếu thiếu dữ liệu, hiển thị thông báo và nút về trang chủ
  if (!schedule || selectedSeats.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <h2 className="text-2xl font-bold mb-4 text-red-600">Không có thông tin đặt vé!</h2>
          <button
            className="bg-primary-600 text-white px-6 py-2 rounded"
            onClick={() => navigate('/')}
          >
            Về trang chủ
          </button>
        </div>
      </div>
    );
  }

  const validate = () => {
    const e = {};
    if (!name || name.trim().length < 2) e.name = 'Vui lòng nhập tên hợp lệ';
    if (!phone || phone.trim().length < 7) e.phone = 'Vui lòng nhập số điện thoại';
    // simple email regex
    const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email || !emailRx.test(email)) e.email = 'Vui lòng nhập email hợp lệ';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const handleContinue = () => {
    // validate inputs first
    if (!validate()) return;
    // show confirmation modal
    setShowConfirm(true);
  };

  const handleConfirm = async () => {
    // If user is logged in, update profile on backend
    setSavingProfile(true);
    try {
      if (user && user.userId) {
        const payload = { fullName: name, phone: phone, email };
        await updateProfile(payload);
      }
      // proceed to payment
      navigate('/payment', {
        state: {
          schedule,
          selectedSeats,
          contact: { name, phone, email },
          extras
        }
      });
    } catch (err) {
      console.error('Error saving profile before checkout', err);
      // show error to user
      setErrors(prev => ({ ...prev, submit: err?.response?.data?.message || err?.message || 'Lỗi khi lưu thông tin' }));
    } finally {
      setSavingProfile(false);
      setShowConfirm(false);
    }
  };

  const departure = schedule?.departureTime ? new Date(schedule.departureTime) : null;
  const arrival = schedule?.arrivalTime ? new Date(schedule.arrivalTime) : null;
  const startPoint = schedule?.startPoint || schedule?.departureStation || '';
  const endPoint = schedule?.endPoint || schedule?.arrivalStation || '';
  const total = getDisplayedPrice(schedule) * selectedSeats.length;
  const fieldClass = (field) => `mt-2 h-12 w-full rounded-xl border bg-white px-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary-500 focus:ring-4 focus:ring-primary-100 ${errors[field] ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'}`;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <section className="border-b border-primary-100 bg-gradient-to-r from-primary-950 via-primary-900 to-primary-700 py-7 text-white">
        <div className="page-shell flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <button type="button" onClick={() => navigate(-1)} className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary-200 hover:text-white"><ArrowLeft size={15} /> Quay lại chọn ghế</button>
            <h1 className="text-3xl font-black tracking-tight">Xác nhận đặt vé</h1>
            <p className="mt-1 text-sm text-primary-100">Kiểm tra hành trình và bổ sung thông tin nhận vé.</p>
          </div>
          <div className="hidden items-center gap-2 text-xs font-bold md:flex"><span className="rounded-full bg-emerald-400/15 px-4 py-2 text-emerald-200">✓ Chọn chuyến</span><ArrowRight size={14} /><span className="rounded-full bg-emerald-400/15 px-4 py-2 text-emerald-200">✓ Chọn ghế</span><ArrowRight size={14} /><span className="rounded-full bg-white px-4 py-2 text-primary-700">3. Xác nhận</span></div>
        </div>
      </section>

      <div className="page-shell py-7 sm:py-9">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_390px]">
          <section className="surface-card overflow-hidden">
            <div className="border-b border-slate-100 p-5 sm:p-7">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-50 text-primary-600"><UserRound size={22} /></span><div><h2 className="text-xl font-black text-slate-900">Thông tin hành khách</h2><p className="mt-0.5 text-sm text-slate-500">Thông tin dùng để gửi vé điện tử và hỗ trợ chuyến đi.</p></div></div>
            </div>
            <div className="space-y-5 p-5 sm:p-7">
              <div>
                <label htmlFor="passenger-name" className="text-sm font-bold text-slate-700">Tên người đi <span className="text-rose-500">*</span></label>
                <div className="relative"><UserRound size={18} className="pointer-events-none absolute left-4 top-6 text-slate-400" /><input id="passenger-name" type="text" value={name} onChange={e => setName(e.target.value)} className={`${fieldClass('name')} pl-11`} placeholder="Nhập họ và tên" required /></div>
                {errors.name && <p className="mt-1.5 text-xs font-semibold text-rose-600">{errors.name}</p>}
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label htmlFor="passenger-phone" className="text-sm font-bold text-slate-700">Số điện thoại <span className="text-rose-500">*</span></label><div className="relative"><Phone size={18} className="pointer-events-none absolute left-4 top-6 text-slate-400" /><input id="passenger-phone" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} className={`${fieldClass('phone')} pl-11`} placeholder="Ví dụ: 0901 234 567" required /></div>{errors.phone && <p className="mt-1.5 text-xs font-semibold text-rose-600">{errors.phone}</p>}</div>
                <div><label htmlFor="passenger-email" className="text-sm font-bold text-slate-700">Email nhận vé <span className="text-rose-500">*</span></label><div className="relative"><Mail size={18} className="pointer-events-none absolute left-4 top-6 text-slate-400" /><input id="passenger-email" type="email" value={email} onChange={e => setEmail(e.target.value)} className={`${fieldClass('email')} pl-11`} placeholder="email@example.com" required /></div>{errors.email && <p className="mt-1.5 text-xs font-semibold text-rose-600">{errors.email}</p>}</div>
              </div>
              {errors.submit && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{errors.submit}</div>}
              <div className="flex gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800"><ShieldCheck size={20} className="mt-0.5 shrink-0" /><p><strong>Thông tin được bảo mật.</strong> Vé và cập nhật chuyến đi sẽ được gửi đến số điện thoại, email bạn cung cấp.</p></div>
            </div>
          </section>

          <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
            <div className="surface-card overflow-hidden">
              <div className="border-b border-slate-100 p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-50 text-primary-600"><BusFront size={21} /></span><div><h2 className="font-black text-slate-900">Hành trình của bạn</h2><p className="text-xs text-slate-500">{schedule?.busName || 'Xe khách'} · {schedule?.busType || 'Ghế tiêu chuẩn'}</p></div></div></div>
              <div className="p-5">
                <div className="mb-5 flex items-center gap-2 text-sm font-bold text-slate-700"><CalendarDays size={17} className="text-primary-500" />{departure?.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</div>
                <div className="grid grid-cols-[1fr_54px_1fr] items-center gap-2">
                  <div><p className="text-xl font-black text-slate-900">{departure?.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p><p className="mt-1 text-sm font-bold text-slate-700">{startPoint}</p></div>
                  <div className="flex items-center text-primary-400"><span className="h-px flex-1 border-t border-dashed border-primary-300" /><BusFront size={18} className="mx-1" /><span className="h-px flex-1 border-t border-dashed border-primary-300" /></div>
                  <div className="text-right"><p className="text-xl font-black text-slate-900">{arrival?.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</p><p className="mt-1 text-sm font-bold text-slate-700">{endPoint}</p></div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Ghế đã chọn</p><p className="mt-1 font-black text-primary-700">{selectedSeats.map(s => s.seatNumber).join(', ')}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Số lượng</p><p className="mt-1 font-black text-slate-800">{selectedSeats.length} ghế</p></div></div>
              </div>
            </div>

            <div className="surface-card p-5">
              <div className="flex items-center justify-between"><span className="font-bold text-slate-600">Tạm tính</span><span className="text-2xl font-black text-primary-700">{formatVnd(total)}</span></div>
              <p className="mt-1 text-right text-xs text-slate-400">Đã bao gồm VAT · Không phí ẩn</p>
              <button onClick={handleContinue} className="btn-primary mt-5 min-h-12 w-full justify-center text-base">Tiếp tục thanh toán <ArrowRight size={18} /></button>
              <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><TicketCheck size={16} className="mt-0.5 shrink-0 text-primary-500" /><span>Biển số xe và thông tin tài xế sẽ được cập nhật trong vé điện tử.</span></div>
            </div>
          </aside>
        </div>
        {/* Confirmation Modal */}
        {showConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={() => !savingProfile && setShowConfirm(false)} />
            <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl">
              <div className="flex items-start justify-between border-b border-slate-100 p-6"><div className="flex gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={23} /></span><div><h3 id="confirm-title" className="text-lg font-black text-slate-900">Xác nhận thông tin</h3><p className="mt-1 text-sm text-slate-500">Kiểm tra lần cuối trước khi thanh toán.</p></div></div><button type="button" disabled={savingProfile} onClick={() => setShowConfirm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Đóng"><X size={19} /></button></div>
              <div className="space-y-3 p-6"><div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><UserRound size={18} className="text-primary-500" /><div><p className="text-xs text-slate-400">Hành khách</p><p className="font-bold text-slate-800">{name}</p></div></div><div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><Phone size={18} className="text-primary-500" /><div><p className="text-xs text-slate-400">Số điện thoại</p><p className="font-bold text-slate-800">{phone}</p></div></div><div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><Mail size={18} className="text-primary-500" /><div className="min-w-0"><p className="text-xs text-slate-400">Email nhận vé</p><p className="truncate font-bold text-slate-800">{email}</p></div></div></div>
              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end"><button type="button" onClick={() => setShowConfirm(false)} disabled={savingProfile} className="btn-secondary justify-center">Chỉnh sửa</button><button type="button" onClick={handleConfirm} disabled={savingProfile} className="btn-primary justify-center">
                  {savingProfile ? 'Đang lưu...' : 'Xác nhận và tiếp tục'}
                </button></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingConfirm;
