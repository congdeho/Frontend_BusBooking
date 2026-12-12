import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight, ArrowRight, BadgePercent, BusFront, CheckCircle2, CircleDollarSign,
  Clock3, Headphones, MapPin, Search, ShieldCheck, Sparkles, TicketCheck,
} from 'lucide-react';
import DatePicker from '../components/DatePicker/DatePicker';
import api from '../services/api';
import vungTauImage from '../assets/destinations/vung-tau.jpg';

const DESTINATION_IMAGES = {
  'đà lạt': 'https://images.unsplash.com/photo-1640407388440-5f5ed318829f?auto=format&fit=crop&w=900&q=82',
  'nha trang': 'https://images.unsplash.com/photo-1691810469041-7f05a6253597?auto=format&fit=crop&w=900&q=82',
  'phan thiết': 'https://images.unsplash.com/photo-1591252215923-9fa0072a556d?auto=format&fit=crop&w=900&q=82',
  'vũng tàu': vungTauImage,
  'vung tau': vungTauImage,
  'phan rang': 'https://cdn.tgdd.vn/Files/2021/07/03/1365363/kinh-nghiem-du-lich-vinh-vinh-hy-ninh-thuan-202107031419407628.jpg',
  'buôn ma thuột': 'https://media.vietravel.com/images/Content/mua-xuan-o-buon-ma-thuot-1266.jpg',
  'bình thuận': 'https://images.unsplash.com/photo-1589295780517-dc44e5f0e2a7?auto=format&fit=crop&w=900&q=82',
};
const ROUTE_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=82';
const getDestinationImage = (route) => DESTINATION_IMAGES[String(route?.endPoint || '').trim().toLowerCase()] || ROUTE_FALLBACK_IMAGE;
const normalizeLocation = (value) => String(value || '').trim().toLocaleLowerCase('vi');

const Home = () => {
  const navigate = useNavigate();
  const [searchData, setSearchData] = useState({ from: '', to: '', date: '' });
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [activeField, setActiveField] = useState(null);
  const [highlight, setHighlight] = useState(-1);
  const [swapRotation, setSwapRotation] = useState(0);

  useEffect(() => {
    let mounted = true;
    api.get('/routes')
      .then(({ data }) => {
        if (mounted) setRoutes(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (mounted) setLoadError('Chưa thể tải danh sách tuyến. Vui lòng thử lại sau.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const locations = useMemo(() => {
    const values = routes.flatMap((route) => [route.startPoint, route.endPoint]).filter(Boolean);
    return Array.from(new Set(values));
  }, [routes]);

  const suggestions = useMemo(() => {
    if (!activeField) return [];
    const currentValue = normalizeLocation(searchData[activeField]);
    const hasSelectedLocation = locations.some((item) => normalizeLocation(item) === currentValue);
    const query = hasSelectedLocation ? '' : currentValue;
    const otherField = activeField === 'from' ? 'to' : 'from';
    const otherLocation = normalizeLocation(searchData[otherField]);
    let availableLocations = locations;

    if (otherLocation) {
      const connectedLocations = routes.flatMap((route) => {
        const startPoint = normalizeLocation(route.startPoint);
        const endPoint = normalizeLocation(route.endPoint);

        if (activeField === 'to' && startPoint === otherLocation) return [route.endPoint];
        if (activeField === 'from' && endPoint === otherLocation) return [route.startPoint];
        return [];
      }).filter(Boolean);

      availableLocations = Array.from(new Set(connectedLocations));
    }

    return availableLocations
      .filter((item) => {
        const normalizedItem = normalizeLocation(item);
        return normalizedItem.includes(query) && normalizedItem !== otherLocation;
      })
      .sort((a, b) => a.localeCompare(b, 'vi'));
  }, [activeField, locations, routes, searchData]);

  const updateField = (field, value) => {
    setSearchData((current) => {
      const next = { ...current, [field]: value };
      const hasDuplicateLocation = normalizeLocation(next.from)
        && normalizeLocation(next.from) === normalizeLocation(next.to);
      setSearchError(hasDuplicateLocation ? 'Điểm đi và điểm đến cần khác nhau.' : '');
      return next;
    });
    setHighlight(-1);
  };

  const pickLocation = (value) => {
    const otherField = activeField === 'from' ? 'to' : 'from';
    if (normalizeLocation(value) === normalizeLocation(searchData[otherField])) {
      setSearchError('Điểm đi và điểm đến cần khác nhau.');
      return;
    }
    updateField(activeField, value);
    setActiveField(null);
  };

  const handleKeyDown = (event) => {
    if (!activeField || suggestions.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlight((current) => Math.min(current + 1, suggestions.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlight((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Enter' && highlight >= 0) {
      event.preventDefault();
      pickLocation(suggestions[highlight]);
    } else if (event.key === 'Escape') {
      setActiveField(null);
    }
  };

  const swapLocations = () => {
    setSearchData((current) => ({ ...current, from: current.to, to: current.from }));
    setSearchError('');
    setSwapRotation((current) => current + 180);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const from = normalizeLocation(searchData.from);
    const to = normalizeLocation(searchData.to);
    if (!from || !to) {
      setSearchError('Vui lòng chọn đầy đủ điểm đi và điểm đến.');
      return;
    }
    if (from === to) {
      setSearchError('Điểm đi và điểm đến cần khác nhau.');
      return;
    }
    const matchingRoutes = routes.filter((route) =>
      route.startPoint?.toLowerCase().includes(from) && route.endPoint?.toLowerCase().includes(to)
    );
    if (routes.length > 0 && matchingRoutes.length === 0) {
      setSearchError('Chưa tìm thấy tuyến phù hợp. Hãy thử một địa điểm khác.');
      return;
    }
    navigate('/schedules', { state: { searchData: { ...searchData, from: searchData.from.trim(), to: searchData.to.trim() } } });
  };

  const choosePopularRoute = (route) => {
    navigate('/schedules', {
      // Popular-route cards represent a route, not a specific travel date.
      // Leave date empty so Schedules can show every upcoming departure.
      state: { route, searchData: { from: route.startPoint, to: route.endPoint, date: '' } },
    });
  };

  const popularRoutes = routes.slice(0, 4);

  return (
    <div className="overflow-hidden bg-slate-50">
      <section className="relative min-h-[520px] bg-primary-950 pb-20 pt-12 text-white sm:pt-16 lg:pt-20">
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <img src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2000&q=82" alt="" className="h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-b from-primary-950/70 via-primary-900/55 to-primary-950/90" />
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        </div>

        <div className="page-shell relative">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-medium text-primary-100 backdrop-blur">
              <Sparkles size={16} className="text-accent-400" /> Hành trình nhẹ nhàng bắt đầu từ đây
            </div>
            <h1 className="text-4xl font-black leading-tight tracking-tight drop-shadow-sm sm:text-5xl">
              Đặt vé xe khách trực tuyến
              <span className="block text-primary-200">nhanh chóng và an tâm</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-200">
              Tìm chuyến, so sánh giá và chọn chỗ ngồi phù hợp trên hàng trăm tuyến xe.
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative mx-auto mt-8 max-w-6xl rounded-3xl border border-white/30 bg-white p-3 text-left shadow-2xl sm:p-4" autoComplete="off">
            <div className="mb-4 flex items-center gap-5 border-b border-slate-100 px-1 pb-3">
              <span className="inline-flex items-center gap-2 border-b-2 border-primary-600 pb-3 text-sm font-black text-primary-700"><BusFront size={19} /> Xe khách</span>
              <span className="text-sm font-semibold text-slate-400">Đặt vé nhanh · Xác nhận tức thì</span>
            </div>
            <div className="grid gap-2 lg:grid-cols-[1fr_48px_1fr_1fr_auto] lg:items-end">
              <LocationField label="Điểm đi" name="from" value={searchData.from} placeholder="Bạn đi từ đâu?" active={activeField === 'from'} suggestions={activeField === 'from' ? suggestions : []} highlight={highlight} onChange={(value) => updateField('from', value)} onFocus={() => { setActiveField('from'); setHighlight(-1); }} onKeyDown={handleKeyDown} onPick={pickLocation} />

              <button type="button" onClick={swapLocations} className="mx-auto hidden h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-primary-600 transition-colors duration-150 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 active:bg-primary-100 lg:flex" aria-label="Đảo điểm đi và điểm đến">
                <span
                  className="inline-flex transition-transform duration-300 ease-out motion-reduce:transition-none"
                  style={{ transform: `rotate(${swapRotation}deg)` }}
                >
                  <ArrowLeftRight size={19} />
                </span>
              </button>

              <LocationField label="Điểm đến" name="to" value={searchData.to} placeholder="Bạn muốn đi đâu?" active={activeField === 'to'} suggestions={activeField === 'to' ? suggestions : []} highlight={highlight} onChange={(value) => updateField('to', value)} onFocus={() => { setActiveField('to'); setHighlight(-1); }} onKeyDown={handleKeyDown} onPick={pickLocation} />

              <DatePicker value={searchData.date} onChange={(date) => updateField('date', date)} minDate={new Date()} optional />

              <button type="submit" className="btn-accent mt-1 h-12 whitespace-nowrap px-7 lg:mt-0">
                <Search size={19} /> Tìm chuyến
              </button>
            </div>
            {searchError && <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700" role="alert">{searchError}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /> Không phí ẩn</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /> Xác nhận tức thì</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500" /> Thanh toán an toàn</span>
            </div>
          </form>
        </div>
      </section>

      <section className="border-b border-primary-900 bg-primary-950 text-white">
        <div className="page-shell grid grid-cols-2 divide-x divide-white/10 lg:grid-cols-4">
          <TrustItem icon={ShieldCheck} title="Chắc chắn có chỗ" />
          <TrustItem icon={Headphones} title="Hỗ trợ 24/7" />
          <TrustItem icon={BadgePercent} title="Nhiều ưu đãi" />
          <TrustItem icon={CircleDollarSign} title="Thanh toán đa dạng" />
        </div>
      </section>

      <section className="page-shell py-16 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-primary-600">Khám phá ngay</p>
            <h2 className="text-3xl font-black tracking-tight text-slate-900">Tuyến đường phổ biến</h2>
            <p className="mt-2 text-slate-500">Những hành trình được lựa chọn nhiều nhất.</p>
          </div>
          <button type="button" onClick={() => navigate('/routes')} className="flex items-center gap-1.5 self-start text-sm font-bold text-primary-700 hover:text-primary-800 sm:self-auto">
            Xem tất cả tuyến <ArrowRight size={17} />
          </button>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Đang tải tuyến đường">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl bg-slate-200" />)}
          </div>
        ) : loadError ? (
          <div className="surface-card p-8 text-center text-slate-600">{loadError}</div>
        ) : popularRoutes.length === 0 ? (
          <div className="surface-card p-8 text-center text-slate-600">Chưa có tuyến đường để hiển thị.</div>
        ) : (
          <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popularRoutes.map((route, index) => (
              <button key={route.routeId || index} type="button" onClick={() => choosePopularRoute(route)} className="group relative h-72 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 text-left shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <img src={getDestinationImage(route)} alt={`Phong cảnh ${route.endPoint}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary-200">Tuyến phổ biến</p>
                  <h3 className="mt-1 truncate text-xl font-black">{route.startPoint} – {route.endPoint}</h3>
                  <div className="mt-3 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xs text-white/70">Giá vé từ</p>
                      <div className="mt-0.5 flex items-baseline gap-2">
                        <p className="text-lg font-black text-accent-400">{route.basePrice ? `${Number(route.basePrice).toLocaleString('vi-VN')}đ` : 'Liên hệ'}</p>
                        {route.originalPrice > route.basePrice && <span className="text-xs text-white/60 line-through">{Number(route.originalPrice).toLocaleString('vi-VN')}đ</span>}
                      </div>
                    </div>
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-primary-700 shadow-lg transition group-hover:translate-x-1"><ArrowRight size={19} /></span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-slate-200 bg-white py-20">
        <div className="page-shell">
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-primary-600">Đơn giản & nhanh chóng</p>
            <h2 className="text-3xl font-black tracking-tight text-slate-900">Ba bước để bắt đầu hành trình</h2>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <Step number="01" icon={Search} title="Tìm chuyến phù hợp" detail="Nhập điểm đi, điểm đến và ngày khởi hành của bạn." />
            <Step number="02" icon={TicketCheck} title="Chọn chỗ yêu thích" detail="So sánh chuyến xe, mức giá và chọn đúng vị trí mong muốn." />
            <Step number="03" icon={ShieldCheck} title="Thanh toán an toàn" detail="Nhận vé điện tử ngay sau khi hoàn tất thanh toán." />
          </div>
        </div>
      </section>
    </div>
  );
};

const LocationField = ({ label, value, placeholder, active, suggestions, highlight, onChange, onFocus, onKeyDown, onPick }) => (
  <div className="relative">
    <label className="mb-2 block text-sm font-bold text-slate-700">{label}</label>
    <div className="relative">
      <MapPin size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => {
          onFocus();
          if (value) event.target.select();
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className="form-control h-12 pl-11"
        aria-expanded={active && suggestions.length > 0}
      />
    </div>
    {active && suggestions.length > 0 && (
      <ul className="absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-lift" role="listbox">
        <li className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wider text-slate-400">Địa điểm gợi ý</li>
        {suggestions.map((item, index) => (
          <li key={item}><button type="button" onMouseDown={(event) => { event.preventDefault(); onPick(item); }} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${index === highlight ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'}`} role="option" aria-selected={index === highlight}><MapPin size={16} />{item}</button></li>
        ))}
      </ul>
    )}
  </div>
);

const TrustItem = ({ icon: Icon, title }) => (
  <div className="flex min-h-20 items-center justify-center gap-2 px-3 py-4 text-center sm:gap-3">
    <Icon size={22} className="shrink-0 text-accent-400" />
    <p className="text-sm font-bold text-white sm:text-base">{title}</p>
  </div>
);

const Step = ({ number, icon: Icon, title, detail }) => (
  <div className="relative text-center">
    <span className="absolute left-1/2 top-0 -translate-x-16 text-6xl font-black text-slate-100">{number}</span>
    <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary-600 text-white shadow-soft"><Icon size={27} /></span>
    <h3 className="mt-5 text-lg font-extrabold text-slate-900">{title}</h3>
    <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">{detail}</p>
  </div>
);

export default Home;
