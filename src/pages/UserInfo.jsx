import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle, CalendarDays, Check, CheckCircle2, ChevronRight, Mail,
  Phone, Save, ShieldCheck, TicketCheck, UserRound,
} from 'lucide-react';
import { getCurrentUser, updateProfile } from '../services/authService';

const genderOptions = [
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
  { value: 'other', label: 'Khác' },
];

const getInitials = (name) => String(name || 'U')
  .trim()
  .split(/\s+/)
  .slice(-2)
  .map((part) => part[0])
  .join('')
  .toUpperCase();

export default function UserInfo() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ fullName: '', phone: '', dob: '', gender: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    const currentUser = getCurrentUser() || {};
    setUser(currentUser);
    setForm({
      fullName: currentUser.fullName || currentUser.name || '',
      phone: currentUser.phone || '',
      dob: currentUser.dob ? new Date(currentUser.dob).toISOString().slice(0, 10) : '',
      gender: currentUser.gender || '',
    });
  }, []);

  const completion = useMemo(() => {
    const values = [form.fullName, user?.email, form.phone, form.dob, form.gender];
    return Math.round((values.filter(Boolean).length / values.length) * 100);
  }, [form, user]);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (msg) setMsg(null);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!user?.userId) {
      navigate('/login');
      return;
    }

    setSaving(true);
    setMsg(null);
    try {
      const updated = await updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        dob: form.dob || null,
        gender: form.gender || null,
      });
      const mergedUser = { ...user, ...updated };
      localStorage.setItem('user', JSON.stringify(mergedUser));
      window.dispatchEvent(new Event('authChanged'));
      setUser(mergedUser);
      setMsg({ type: 'success', text: 'Thông tin tài khoản đã được cập nhật.' });
    } catch (error) {
      setMsg({
        type: 'error',
        text: error?.response?.data?.message || error?.message || 'Không thể lưu thông tin. Vui lòng thử lại.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-20">
      <section className="border-b border-slate-200 bg-white">
        <div className="page-shell py-9 sm:py-11">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary-700">
            <ShieldCheck size={15} /> Trung tâm tài khoản
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Thông tin tài khoản</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Quản lý thông tin cá nhân để đặt vé nhanh hơn và nhận hỗ trợ chính xác khi cần.
          </p>
        </div>
      </section>

      <section className="page-shell pt-8 sm:pt-10">
        <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft lg:sticky lg:top-28">
            <div className="bg-gradient-to-br from-primary-700 via-primary-600 to-primary-500 p-6 text-white">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/15 text-xl font-black ring-1 ring-white/25 backdrop-blur">
                {getInitials(form.fullName)}
              </div>
              <h2 className="mt-4 truncate text-xl font-black">{form.fullName || 'Tài khoản của bạn'}</h2>
              <p className="mt-1 truncate text-sm text-primary-100">{user?.email || 'Chưa cập nhật email'}</p>
            </div>

            <div className="p-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-600">Mức độ hoàn thiện</span>
                  <span className="text-primary-700">{completion}%</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full bg-primary-600 transition-all" style={{ width: `${completion}%` }} />
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  {completion === 100 ? 'Hồ sơ của bạn đã đầy đủ.' : 'Bổ sung các mục còn thiếu để được hỗ trợ tốt hơn.'}
                </p>
              </div>

              <nav className="mt-4 space-y-1" aria-label="Tài khoản">
                <button type="button" className="flex w-full items-center gap-3 rounded-xl bg-primary-50 px-4 py-3 text-left text-sm font-bold text-primary-700">
                  <UserRound size={19} /> Thông tin cá nhân
                </button>
                <button type="button" onClick={() => navigate('/my-bookings')} className="group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-950">
                  <TicketCheck size={19} /> Vé của tôi
                  <ChevronRight size={17} className="ml-auto transition group-hover:translate-x-0.5" />
                </button>
              </nav>
            </div>
          </aside>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600"><UserRound size={21} /></span>
                <div>
                  <h2 className="text-xl font-black text-slate-950">Thông tin cá nhân</h2>
                  <p className="mt-1 text-sm text-slate-500">Các thông tin này được dùng khi bạn đặt và quản lý vé.</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-5 sm:p-7">
              {msg && (
                <div className={`mb-6 flex items-start gap-3 rounded-2xl p-4 text-sm font-semibold ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {msg.type === 'success' ? <CheckCircle2 size={20} className="shrink-0" /> : <AlertCircle size={20} className="shrink-0" />}
                  <span>{msg.text}</span>
                </div>
              )}

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Họ và tên" required icon={UserRound}>
                  <input value={form.fullName} onChange={(e) => handleChange('fullName', e.target.value)} className="form-control pl-11" placeholder="Nhập họ và tên" required />
                </Field>

                <Field label="Email" icon={Mail} hint="Email đăng nhập không thể thay đổi tại đây">
                  <input value={user?.email || ''} className="form-control cursor-not-allowed bg-slate-50 pl-11 text-slate-500" readOnly aria-readonly="true" />
                </Field>

                <Field label="Số điện thoại" icon={Phone}>
                  <input value={form.phone} onChange={(e) => handleChange('phone', e.target.value.replace(/[^0-9+\s]/g, ''))} className="form-control pl-11" inputMode="tel" maxLength={15} placeholder="Ví dụ: 0901 234 567" />
                </Field>

                <Field label="Ngày sinh" icon={CalendarDays}>
                  <input type="date" value={form.dob} onChange={(e) => handleChange('dob', e.target.value)} className="form-control pl-11" max={new Date().toISOString().slice(0, 10)} />
                </Field>
              </div>

              <fieldset className="mt-6">
                <legend className="text-sm font-bold text-slate-800">Giới tính</legend>
                <div className="mt-2 grid grid-cols-3 gap-3">
                  {genderOptions.map((option) => {
                    const active = form.gender === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleChange('gender', option.value)}
                        className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition ${active ? 'border-primary-600 bg-primary-50 text-primary-700 ring-2 ring-primary-100' : 'border-slate-200 text-slate-600 hover:border-primary-200 hover:bg-slate-50'}`}
                      >
                        {active && <Check size={16} />} {option.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={16} className="text-emerald-600" /> Thông tin của bạn được bảo mật an toàn.</p>
                <button disabled={saving} type="submit" className="btn-primary min-w-36">
                  {saving ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Đang lưu...</> : <><Save size={18} /> Lưu thay đổi</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}

const Field = ({ label, required, icon: Icon, hint, children }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-bold text-slate-800">{label}{required && <span className="ml-1 text-rose-500">*</span>}</span>
    <span className="relative block">
      <Icon size={18} className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-slate-400" />
      {children}
    </span>
    {hint && <span className="mt-1.5 block text-xs text-slate-400">{hint}</span>}
  </label>
);
