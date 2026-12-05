import React, { useEffect, useState } from 'react';
import api from '../services/api';
import { BUS_FALLBACK_IMAGE, getBusImageFromSchedule } from '../utils/busImages'
import { useLocation, useNavigate } from 'react-router-dom';
import { FaMapMarkerAlt, FaCalendarAlt, FaSearch } from 'react-icons/fa';
import { ArrowRight, BusFront, CalendarDays, Clock3, Filter, MapPin, SearchX, ShieldCheck, Sparkles, UsersRound } from 'lucide-react';

const Schedules = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const incomingRoute = location.state?.route;
  const incomingSearch = location.state?.searchData;
  // Lấy điểm đón/trả mặc định từ route nếu có
  // Keep inputs visually showing route points but avoid applying them as filters
  // on initial load (prevents accidental empty results). searchData.from/to
  // start empty so the first fetch shows all schedules for the route.
  const [searchData, setSearchData] = useState({
    from: '',
    to: '',
    date: ''
  });
  // If multiple routes match the free-text search, store them here and let user choose
  const [resolvedRoutes, setResolvedRoutes] = useState(null);
  // The route the user selected to view schedules for (or incomingRoute if provided)
  const [selectedRoute, setSelectedRoute] = useState(incomingRoute || null);
  // Bộ lọc loại xe
  const [busTypeFilter, setBusTypeFilter] = useState('');
  // Bộ lọc sắp xếp
  const [sortOption, setSortOption] = useState('earliest');
  // Lưu lại tất cả schedules để lọc phía client nếu cần
  const [allSchedules, setAllSchedules] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Initialize searchData from incoming state if provided
  useEffect(() => {
    if (incomingSearch) {
      setSearchData(prev => ({ ...prev, ...incomingSearch }));
    } else if (incomingRoute) {
      // prefill from/to if route provided
      setSearchData(prev => ({ ...prev, from: incomingRoute.startPoint || '', to: incomingRoute.endPoint || '' }));
    }
  }, [incomingSearch, incomingRoute]);

  // Fetch schedules for a given route (exposed so UI can call it when user selects a route)
  const fetchForRoute = async (r) => {
    if (!r || !r.routeId) return;
    setSelectedRoute(r);
    setLoading(true);
    setLoadError('');
    try {
      const params = { routeId: r.routeId };
      if (searchData.date) params.date = searchData.date;
      const res = await api.get('/schedules', { params });
      const data = Array.isArray(res.data) ? res.data : [];
      // Without an explicit date (for example from a popular-route card),
      // only show departures users can still book.
      const visibleSchedules = searchData.date
        ? data
        : data.filter((schedule) => {
            const departure = schedule.departureTime ? new Date(schedule.departureTime) : null;
            const status = String(schedule.status || '').toUpperCase();
            return departure && departure.getTime() > Date.now()
              && !['CANCELLED', 'ARRIVED', 'COMPLETED'].includes(status);
          });
      setAllSchedules(visibleSchedules);
    } catch (err) {
      console.error('Error fetching schedules for route:', err);
      setAllSchedules([]);
      setLoadError('Không thể tải danh sách chuyến. Vui lòng kiểm tra kết nối và thử lại.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // If we have an explicit route object from navigation, use it immediately
    if (incomingRoute && incomingRoute.routeId) {
      fetchForRoute(incomingRoute);
      return;
    }

    // If searchData contains routeId, use it
    if (searchData.routeId) {
      fetchForRoute({ routeId: searchData.routeId });
      return;
    }

    // Otherwise, if user provided from/to (text), try to resolve a route via /routes endpoint
    const tryResolveRouteAndFetch = async () => {
      if (searchData.from.trim() === '' && searchData.to.trim() === '') {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const params = {};
        if (searchData.from) params.startPoint = searchData.from;
        if (searchData.to) params.endPoint = searchData.to;
        // backend: GET /api/routes may support query params; try to fetch matching routes
        const rres = await api.get('/routes', { params });
        const found = rres.data || [];
        if (found.length === 1) {
          // single match -> fetch schedules
          await fetchForRoute(found[0]);
        } else if (found.length > 1) {
          // multiple matches -> show selection UI and do not fetch schedules yet
          setResolvedRoutes(found);
          setAllSchedules([]);
        } else {
          setAllSchedules([]);
        }
      } catch (err) {
        console.error('Error resolving route from searchData', err);
        setAllSchedules([]);
        setLoadError('Không thể tìm tuyến đường lúc này. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };

    tryResolveRouteAndFetch();
  }, [incomingRoute, searchData.date, searchData.from, searchData.to, searchData.routeId]);

  // Called when user explicitly selects a route from the resolvedRoutes list
  const selectRoute = async (r) => {
    setResolvedRoutes(null);
    await fetchForRoute(r);
  };

  // Lọc và sắp xếp
  useEffect(() => {
    let filtered = allSchedules;

    // Nếu không có departureStation/arrivalStation, fallback sang startPoint/endPoint
    if (searchData.from.trim() !== '') {
      const needleFrom = searchData.from.trim().toLowerCase();
      filtered = filtered.filter(sch => {
        // Prefer schedule-specific station, fallback to route's startPoint when available
        const dep = (sch.departureStation || sch.startPoint || (selectedRoute && selectedRoute.startPoint) || '');
        const hay = String(dep).toLowerCase();
        const match = hay.includes(needleFrom);
        return match;
      });
    }
    if (searchData.to.trim() !== '') {
      const needleTo = searchData.to.trim().toLowerCase();
      filtered = filtered.filter(sch => {
        // Prefer schedule-specific station, fallback to route's endPoint when available
        const arr = (sch.arrivalStation || sch.endPoint || (selectedRoute && selectedRoute.endPoint) || '');
        const hay = String(arr).toLowerCase();
        const match = hay.includes(needleTo);
        return match;
      });
    }
    if (busTypeFilter) {
      filtered = filtered.filter(sch =>
        sch.busType?.toLowerCase().includes(busTypeFilter.toLowerCase())
      );
    }
    // Helper: get canonical price to use for display/sorting
    const getPriceValue = (sch) => {
      // Prefer backend computed fields
      if (typeof sch.computedPrice === 'number') return sch.computedPrice;
      if (sch.priceBreakdown && typeof sch.priceBreakdown.finalPrice === 'number') return sch.priceBreakdown.finalPrice;
      // fallback to older fields
      if (typeof sch.price === 'number') return sch.price;
      if (typeof sch.basePrice === 'number') return sch.basePrice;
      if (selectedRoute && typeof selectedRoute.basePrice === 'number') return selectedRoute.basePrice;
      return 0;
    };

    // Sắp xếp
    if (sortOption === 'earliest') {
      filtered = [...filtered].sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
    } else if (sortOption === 'latest') {
      filtered = [...filtered].sort((a, b) => new Date(b.departureTime) - new Date(a.departureTime));
    } else if (sortOption === 'priceAsc') {
      filtered = [...filtered].sort((a, b) => getPriceValue(a) - getPriceValue(b));
    } else if (sortOption === 'priceDesc') {
      filtered = [...filtered].sort((a, b) => getPriceValue(b) - getPriceValue(a));
    }
    setSchedules(filtered);
  }, [allSchedules, searchData.from, searchData.to, busTypeFilter, sortOption]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSearchData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // Khi submit, fetch lại dữ liệu với các tham số tìm kiếm mới
    setLoading(true);
    // prefer incomingRoute if present, otherwise try to use searchData.routeId
    const rid = incomingRoute?.routeId || searchData.routeId;
    if (!rid) {
      // try resolving route first via /routes
      setLoading(false);
      return;
    }
    const params = { routeId: rid };
    if (searchData.date) params.date = searchData.date;
    api.get('/schedules', { params })
      .then(res => {
        const data = res.data || [];
        const bookableData = searchData.date
          ? data
          : data.filter((schedule) => {
              const departure = schedule.departureTime ? new Date(schedule.departureTime) : null;
              const status = String(schedule.status || '').toUpperCase();
              return departure && departure.getTime() > Date.now()
                && !['CANCELLED', 'ARRIVED', 'COMPLETED'].includes(status);
            });
        // Lọc theo điểm đón và điểm trả ngay sau khi fetch
        let filtered = bookableData;
        if (searchData.from.trim() !== '') {
          filtered = filtered.filter(sch =>
            sch.departureStation?.toLowerCase().includes(searchData.from.trim().toLowerCase())
          );
        }
        if (searchData.to.trim() !== '') {
          filtered = filtered.filter(sch =>
            sch.arrivalStation?.toLowerCase().includes(searchData.to.trim().toLowerCase())
          );
        }
        setAllSchedules(bookableData); // lưu tất cả chuyến còn có thể đặt
        setSchedules(filtered); // hiển thị kết quả tìm kiếm
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  // Lấy danh sách loại xe duy nhất cho bộ lọc
  const busTypes = Array.from(new Set(allSchedules.map(sch => sch.busType).filter(Boolean)));

  const formatTime = (value) => value
    ? new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : '--:--';
  const formatDate = (value) => value
    ? new Date(value).toLocaleDateString('vi-VN')
    : (searchData.date || 'Chưa chọn ngày');
  const getDuration = (startValue, endValue) => {
    if (!startValue || !endValue) return 'Đang cập nhật';
    const minutes = Math.max(0, Math.round((new Date(endValue) - new Date(startValue)) / 60000));
    const hours = Math.floor(minutes / 60);
    return `${hours} giờ${minutes % 60 ? ` ${minutes % 60} phút` : ''}`;
  };
  const getPrice = (schedule) => schedule.computedPrice
    ?? schedule.priceBreakdown?.finalPrice
    ?? schedule.price
    ?? schedule.basePrice
    ?? selectedRoute?.basePrice
    ?? 0;

  // no explicit early return; page supports searching by from/to or using incomingRoute

  return (
    <div className="bg-slate-50 pb-16">
      <section className="border-b border-primary-100 bg-gradient-to-br from-primary-950 via-primary-900 to-primary-700 py-8 text-white sm:py-10">
        <div className="page-shell">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-primary-100"><Sparkles size={14} /> Chọn chuyến phù hợp nhất</span>
              <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Lịch trình xe khách</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-primary-100">So sánh giờ khởi hành, loại xe và giá vé minh bạch trong cùng một màn hình.</p>
            </div>
            <div className="hidden items-center gap-2 text-xs font-bold sm:flex">
              <span className="rounded-full bg-white px-4 py-2 text-primary-700">1. Chọn chuyến</span><ArrowRight size={15} className="text-primary-200" />
              <span className="rounded-full bg-white/10 px-4 py-2 text-primary-100">2. Chọn ghế</span><ArrowRight size={15} className="text-primary-200" />
              <span className="rounded-full bg-white/10 px-4 py-2 text-primary-100">3. Thanh toán</span>
            </div>
          </div>
        </div>
      </section>

      <div className="page-shell -mt-1 pt-6">
      <div className="hidden" aria-label="Tiến trình đặt vé">
        <span className="rounded-full bg-primary-600 px-4 py-2 text-xs font-bold text-white">1. Chọn chuyến</span>
        <span className="h-px w-10 bg-slate-300" />
        <span className="rounded-full bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-500">2. Chọn ghế</span>
        <span className="h-px w-10 bg-slate-300" />
        <span className="rounded-full bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-500">3. Thanh toán</span>
      </div>
      {/* Thanh tìm kiếm chuyến ở trên */}
      <div className="surface-card mx-auto mb-7 p-4 sm:p-5">
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          {/* Điểm đi */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">Điểm đón</label>
            <div className="relative">
              <FaMapMarkerAlt className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
              <input
                type="text"
                name="from"
                value={searchData.from || incomingRoute?.startPoint || ''}
                onChange={handleInputChange}
                placeholder="Nhập điểm đón"
                className="form-control pl-11"
              />
            </div>
          </div>
          {/* Điểm đến */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">Điểm trả</label>
            <div className="relative">
              <FaMapMarkerAlt className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
              <input
                type="text"
                name="to"
                value={searchData.to || incomingRoute?.endPoint || ''}
                onChange={handleInputChange}
                placeholder="Nhập điểm trả"
                className="form-control pl-11"
              />
            </div>
          </div>
          {/* Ngày đi */}
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">Ngày đi</label>
            <div className="relative">
              <FaCalendarAlt className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
              <input
                type="date"
                name="date"
                value={searchData.date}
                onChange={handleInputChange}
                className="form-control pl-11"
              />
            </div>
          </div>
          {/* Nút tìm kiếm */}
          <div>
            <button
              type="submit"
              className="btn-primary w-full"
            >
              <FaSearch />
              <span>Tìm chuyến</span>
            </button>
          </div>
        </form>
      </div>
      {/* Layout 2 cột: Bộ lọc bên trái, danh sách chuyến bên phải */}
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7">
        {/* Sidebar bộ lọc */}
        <aside className="surface-card h-fit w-full p-5 lg:sticky lg:top-28">
          <div className="mb-5 flex items-center gap-2 border-b border-slate-100 pb-4"><span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-50 text-primary-600"><Filter size={18} /></span><div><p className="font-extrabold text-slate-900">Bộ lọc chuyến</p><p className="text-xs text-slate-400">Tìm lựa chọn phù hợp</p></div></div>
          <div className="mb-6">
            <h3 className="mb-3 font-extrabold text-slate-900">Sắp xếp theo</h3>
            <div className="space-y-1 text-sm text-slate-600">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'earliest'}
                  onChange={() => setSortOption('earliest')}
                />
                <span>Giờ đi sớm nhất</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'latest'}
                  onChange={() => setSortOption('latest')}
                />
                <span>Giờ đi muộn nhất</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'priceAsc'}
                  onChange={() => setSortOption('priceAsc')}
                />
                <span>Giá tăng dần</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-50">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'priceDesc'}
                  onChange={() => setSortOption('priceDesc')}
                />
                <span>Giá giảm dần</span>
              </label>
            </div>
          </div>
          {/* Bộ lọc loại xe */}
          {busTypes.length > 0 && (
            <div className="mb-6">
              <h3 className="mb-3 font-extrabold text-slate-900">Loại xe</h3>
              <div className="flex flex-col gap-2">
                <button
                  className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${busTypeFilter === '' ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-primary-200 hover:bg-primary-50'}`}
                  onClick={() => setBusTypeFilter('')}
                  type="button"
                >
                  Tất cả
                </button>
                {busTypes.map(type => (
                  <button
                    key={type}
                    className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${busTypeFilter === type ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-primary-200 hover:bg-primary-50'}`}
                    onClick={() => setBusTypeFilter(type)}
                    type="button"
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* Có thể bổ sung thêm các bộ lọc khác ở đây */}
        </aside>
        {/* Danh sách chuyến xe */}
        <main className="min-w-0">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h1 className="mb-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {(selectedRoute?.startPoint || incomingRoute?.startPoint || searchData.from || 'Điểm đi') } <span className="text-primary-500">→</span> {(selectedRoute?.endPoint || incomingRoute?.endPoint || searchData.to || 'Điểm đến')}
            </h1>
            <p className="text-slate-500">{loading ? 'Đang tìm chuyến phù hợp...' : `${schedules.length} chuyến xe phù hợp`}</p>
            </div>
            {!loading && schedules.length > 0 && <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">Cập nhật theo thời gian thực</span>}
          </div>

          {/* If multiple candidate routes were found, let the user pick which one */}
          {resolvedRoutes && resolvedRoutes.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Chọn tuyến phù hợp</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resolvedRoutes.map(r => (
                  <div key={r.routeId} className="surface-card flex items-center justify-between p-4">
                    <div>
                      <div className="font-semibold">{r.startPoint} → {r.endPoint}</div>
                      <div className="text-sm text-gray-500">
                        {r.distanceKm ? `${r.distanceKm} km` : ''} {r.basePrice ? `- ${Number(r.basePrice).toLocaleString('vi-VN')}đ` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="btn-primary min-h-10 px-4 py-2 text-sm"
                        onClick={() => selectRoute(r)}
                      >
                        Chọn tuyến
                      </button>
                      <button
                        className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        onClick={() => setResolvedRoutes(null)}
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadError ? (
            <div className="surface-card px-6 py-14 text-center"><SearchX size={32} className="mx-auto text-rose-400" /><h3 className="mt-4 text-lg font-extrabold text-slate-900">Không thể tải lịch trình</h3><p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{loadError}</p><button type="button" onClick={() => window.location.reload()} className="btn-primary mt-5">Thử lại</button></div>
          ) : loading ? (
            <div className="space-y-4" aria-label="Đang tải chuyến xe">
              {[0, 1, 2].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl bg-slate-200" />)}
            </div>
          ) : schedules.length === 0 ? (
            <div className="surface-card px-6 py-14 text-center">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-slate-100 text-2xl">🚌</div>
              <h3 className="text-lg font-extrabold text-slate-900">Chưa tìm thấy chuyến phù hợp</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">Thử đổi ngày đi, loại xe hoặc chọn một tuyến đường khác.</p>
              <button type="button" onClick={() => { setBusTypeFilter(''); setSortOption('default'); }} className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">Xóa bộ lọc</button>
            </div>
          ) : (
            <div className="space-y-4">
              {schedules.map((sch) => {
                const departure = sch.departureStation || sch.startPoint || selectedRoute?.startPoint || 'Điểm đón';
                const arrival = sch.arrivalStation || sch.endPoint || selectedRoute?.endPoint || 'Điểm trả';
                const price = getPrice(sch);
                return <article
                  key={sch.scheduleId}
                  className="surface-card group overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lift"
                >
                  <div className="grid gap-0 xl:grid-cols-[210px_minmax(0,1fr)_190px]">
                    <div className="relative min-h-44 overflow-hidden bg-slate-100 xl:min-h-full">
                      <img src={getBusImageFromSchedule(sch)} alt={`Xe ${sch.busName || sch.busType || 'khách'}`} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = BUS_FALLBACK_IMAGE; }} />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-primary-700 shadow-sm">Được đề xuất</span>
                      <div className="absolute bottom-3 left-3 right-3 text-white"><p className="font-black">{sch.busName || 'BusBooking Express'}</p><p className="mt-0.5 text-xs text-white/80">{sch.busType || 'Xe chất lượng cao'}</p></div>
                    </div>

                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700"><BusFront size={13} className="mr-1 inline" />{sch.totalSeats ? `${sch.totalSeats} chỗ` : 'Xe khách'}</span>{sch.rating && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">★ {sch.rating}</span>}<span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><ShieldCheck size={13} className="mr-1 inline" />An tâm đặt vé</span></div>

                      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_70px_minmax(0,1fr)] items-center gap-3">
                        <div><p className="text-2xl font-black text-slate-950">{formatTime(sch.departureTime)}</p><p className="mt-1 flex items-center gap-1.5 truncate text-sm font-semibold text-slate-600"><MapPin size={14} className="shrink-0 text-primary-500" />{departure}</p></div>
                        <div className="text-center"><p className="text-[11px] font-semibold text-slate-400">{getDuration(sch.departureTime, sch.arrivalTime)}</p><div className="my-2 flex items-center"><span className="h-2 w-2 rounded-full border-2 border-primary-400" /><span className="h-px flex-1 border-t border-dashed border-primary-300" /><BusFront size={16} className="text-primary-500" /><span className="h-px flex-1 border-t border-dashed border-primary-300" /><span className="h-2 w-2 rounded-full bg-primary-500" /></div><p className="text-[10px] text-slate-400">Đi thẳng</p></div>
                        <div className="text-right"><p className="text-2xl font-black text-slate-950">{formatTime(sch.arrivalTime)}</p><p className="mt-1 flex items-center justify-end gap-1.5 truncate text-sm font-semibold text-slate-600">{arrival}<MapPin size={14} className="shrink-0 text-rose-500" /></p></div>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500"><span className="flex items-center gap-1.5"><CalendarDays size={15} className="text-primary-500" />{formatDate(sch.departureTime)}</span><span className="flex items-center gap-1.5"><UsersRound size={15} className="text-primary-500" />{typeof sch.availableSeats === 'number' ? `Còn ${sch.availableSeats} ghế` : 'Còn chỗ'}</span><span className="flex items-center gap-1.5"><Clock3 size={15} className="text-primary-500" />Đón đúng giờ</span></div>
                    </div>

                    <div className="flex flex-col justify-center border-t border-slate-100 bg-slate-50/70 p-5 xl:border-l xl:border-t-0 xl:text-right">
                      <p className="text-xs font-semibold text-slate-400">Giá vé từ</p><p className="mt-1 text-2xl font-black text-primary-700">{price ? `${Number(price).toLocaleString('vi-VN')}đ` : 'Liên hệ'}</p><p className="mt-1 text-xs text-slate-400">Đã gồm thuế và phí</p>
                      <button className="btn-accent mt-5 w-full" onClick={() => navigate('/booking', { state: { schedule: {
                        ...sch,
                        startPoint: sch.startPoint || selectedRoute?.startPoint,
                        endPoint: sch.endPoint || selectedRoute?.endPoint,
                        departureStation: sch.departureStation || selectedRoute?.startPoint,
                        arrivalStation: sch.arrivalStation || selectedRoute?.endPoint,
                      } } })}>Chọn chuyến <ArrowRight size={17} /></button>
                    </div>
                  </div>
                </article>;
              })}
            </div>
          )}
        </main>
      </div>
      </div>
    </div>
  );
};

export default Schedules;
