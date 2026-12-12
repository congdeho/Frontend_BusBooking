import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, BusFront, CalendarDays, CheckCircle2, ChevronRight, Clock3,
  CreditCard, MapPin, ReceiptText, Search, TicketCheck, WalletCards, X,
} from 'lucide-react';
import { getUserBookings, getBookingDetails, requestBookingCancellation } from '../services/bookingService';
import { createCheckout } from '../services/paymentService';

const STATUS_META = {
  CONFIRMED: { label: 'Đã xác nhận', className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10', dot: 'bg-emerald-500' },
  PENDING: { label: 'Chờ thanh toán', className: 'bg-amber-50 text-amber-700 ring-amber-600/10', dot: 'bg-amber-500' },
  EXPIRED: { label: 'Checkout hết hạn', className: 'bg-slate-100 text-slate-600 ring-slate-600/10', dot: 'bg-slate-400' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-rose-50 text-rose-700 ring-rose-600/10', dot: 'bg-rose-500' },
  COMPLETED: { label: 'Đã hoàn thành', className: 'bg-blue-50 text-blue-700 ring-blue-600/10', dot: 'bg-blue-500' },
};

const BOARDABLE_TICKETS = ['ISSUED', 'BOOKED', 'CHECKED_IN'];
const WAITING_TO_BOARD = { label: 'Chờ lên xe', color: 'bg-amber-50 text-amber-800' };
const TICKET_META = {
  BOARDED: { label: 'Đã lên xe', color: 'bg-primary-50 text-primary-700' },
  USED: { label: 'Đã hoàn tất chuyến', color: 'bg-emerald-50 text-emerald-800' },
  CANCELLED: { label: 'Vé đã hủy', color: 'bg-rose-50 text-rose-700' },
  REFUNDED: { label: 'Đã hoàn tiền', color: 'bg-rose-50 text-rose-700' },
  NO_SHOW: { label: 'Vắng mặt', color: 'bg-slate-100 text-slate-700' },
};

const getId = (booking) => booking?.bookingId || booking?.booking_id || booking?.id;
const getStatus = (booking) => String(booking?.status || 'PENDING').toUpperCase();
const getRoute = (booking) => booking?.schedule?.route || booking?.route || 'Chưa cập nhật tuyến';
const getAmount = (booking) => Number(booking?.finalAmount ?? booking?.totalAmount ?? 0);
const getBookingDate = (booking) => booking?.bookingDate || booking?.createdAt || booking?.created_at;

const formatCurrency = (amount) => Number(amount || 0).toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
const formatDate = (value) => value
  ? new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(value))
  : '--/--/----';
const formatTime = (value) => value
  ? new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))
  : '--:--';

const splitRoute = (value) => {
  const route = String(value || '');
  const parts = route.split(/\s*(?:→|–|—| - )\s*/).filter(Boolean);
  return parts.length >= 2 ? [parts[0], parts.slice(1).join(' - ')] : [route || 'Điểm đi', 'Điểm đến'];
};

const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || { label: status, className: 'bg-slate-100 text-slate-700 ring-slate-600/10', dot: 'bg-slate-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${meta.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />{meta.label}
    </span>
  );
};

const MyBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [openingCheckout, setOpeningCheckout] = useState(false);
  const cancellationUpdate = useRef(0);
  const selectedId = getId(selected);

  useEffect(() => {
    let mounted = true;
    const fetchBookings = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}') || {};
        const userId = user.userId || user.id;
        if (!userId) {
          navigate('/login');
          return;
        }
        const data = await getUserBookings(userId);
        const safeDate = (booking) => new Date(getBookingDate(booking) || 0).getTime();
        const sorted = (Array.isArray(data) ? data : []).slice().sort((a, b) => safeDate(b) - safeDate(a));
        if (mounted) setBookings(sorted);
      } catch (error) {
        if (mounted) setLoadError(error?.response?.data?.message || 'Không thể tải danh sách vé. Vui lòng thử lại sau.');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchBookings();
    return () => { mounted = false; };
  }, [navigate]);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setModalOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalOpen]);

  useEffect(() => {
    if (!modalOpen || !selectedId) return undefined;
    let closed = false;
    let requesting = false;
    let loaded = false;
    let shouldRefresh = true;

    async function refreshDetails() {
      if (requesting || !shouldRefresh || document.hidden) return;
      requesting = true;
      const previousUpdate = cancellationUpdate.current;
      try {
        const data = await getBookingDetails(selectedId);
        if (closed || previousUpdate !== cancellationUpdate.current) return;
        loaded = true;
        shouldRefresh = (['PENDING', 'CONFIRMED'].includes(data.status)
          && !['ARRIVED', 'COMPLETED', 'CANCELLED'].includes(data.schedule?.status))
          || !!data.tickets?.some((ticket) => ticket.status === 'BOARDED');
        setDetails(data);
        setDetailError('');
        setBookings((current) => current.some((booking) => getId(booking) === selectedId && booking.status !== data.status)
          ? current.map((booking) => getId(booking) === selectedId ? { ...booking, status: data.status } : booking)
          : current);
      } catch (error) {
        if (!closed && !loaded) setDetailError(error?.response?.data?.detail || 'Không thể tải chi tiết đơn. Vui lòng thử lại.');
      } finally {
        requesting = false;
      }
    }

    refreshDetails();
    const refreshTimer = window.setInterval(refreshDetails, 5000);
    return () => {
      closed = true;
      window.clearInterval(refreshTimer);
    };
  }, [modalOpen, selectedId]);

  const ticketBookings = useMemo(() => bookings.filter((booking) => getStatus(booking) !== 'EXPIRED'), [bookings]);

  const counts = useMemo(() => ({
    ALL: ticketBookings.length,
    CONFIRMED: ticketBookings.filter((booking) => getStatus(booking) === 'CONFIRMED').length,
    PENDING: ticketBookings.filter((booking) => getStatus(booking) === 'PENDING').length,
    CANCELLED: ticketBookings.filter((booking) => getStatus(booking) === 'CANCELLED').length,
  }), [ticketBookings]);

  const filteredBookings = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return ticketBookings.filter((booking) => {
      const matchesStatus = activeFilter === 'ALL' || getStatus(booking) === activeFilter;
      const searchable = `${getId(booking)} ${getRoute(booking)}`.toLowerCase();
      return matchesStatus && (!keyword || searchable.includes(keyword));
    });
  }, [activeFilter, ticketBookings, query]);

  const openDetails = (booking) => {
    setSelected(booking);
    setDetails(null);
    setDetailError('');
    setPaymentError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
    setDetails(null);
    setDetailError('');
  };

  const resumeCheckout = async () => {
    if (openingCheckout || !details?.bookingId) return;
    setOpeningCheckout(true);
    setPaymentError('');
    try {
      const checkout = await createCheckout(details.bookingId);
      if (!checkout.paymentUrl) throw new Error('Không nhận được liên kết thanh toán');
      window.location.assign(checkout.paymentUrl);
    } catch (error) {
      setPaymentError(error.response?.data?.detail || error.message || 'Không thể mở lại thanh toán');
    } finally {
      setOpeningCheckout(false);
    }
  };

  const submitCancellation = async (bookingId, reason) => {
    const request = await requestBookingCancellation(bookingId, reason);
    cancellationUpdate.current += 1;
    setDetails((current) => current?.bookingId === bookingId ? {
      ...current,
      cancellationRequest: request,
      meta: { ...current.meta, canRequestCancellation: false },
    } : current);
  };

  const filters = [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'CONFIRMED', label: 'Đã xác nhận' },
    { key: 'PENDING', label: 'Chờ thanh toán' },
    { key: 'CANCELLED', label: 'Đã hủy / hoàn tiền' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary-700">
                <TicketCheck size={15} /> Hành trình của bạn
              </div>
              <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Vé của tôi</h1>
              <p className="mt-2 text-slate-500">Quản lý vé, theo dõi trạng thái và xem lại các chuyến đi.</p>
            </div>
            <button type="button" onClick={() => navigate('/')} className="btn-primary shrink-0 self-start sm:self-auto">
              <BusFront size={18} /> Đặt chuyến mới
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1800px] px-4 pb-4 sm:px-6 lg:px-8">
        <div className="mb-8 mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard icon={ReceiptText} label="Tổng đơn đặt vé" value={counts.ALL} color="blue" />
          <SummaryCard icon={CheckCircle2} label="Đã xác nhận" value={counts.CONFIRMED} color="emerald" />
          <SummaryCard icon={Clock3} label="Chờ thanh toán" value={counts.PENDING} color="amber" />
          <SummaryCard icon={WalletCards} label="Đã hủy / hoàn tiền" value={counts.CANCELLED} color="rose" />
        </div>

        <div className="surface-card overflow-hidden">
          <div className="border-b border-slate-100 p-4 sm:p-5">
            <div className="booking-toolbar-grid grid gap-4">
              <div className="flex max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                {filters.map((filter) => (
                  <button key={filter.key} type="button" onClick={() => setActiveFilter(filter.key)} className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-bold transition ${activeFilter === filter.key ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                    {filter.label} <span className={`ml-1 text-xs ${activeFilter === filter.key ? 'text-primary-500' : 'text-slate-400'}`}>{counts[filter.key]}</span>
                  </button>
                ))}
              </div>
              <label className="relative block min-w-0 w-full">
                <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input aria-label="Tìm kiếm vé" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo mã hoặc tuyến..." className="form-control py-2.5 pl-10 text-sm" />
              </label>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="space-y-4" aria-label="Đang tải danh sách vé">
                {[0, 1, 2].map((item) => <div key={item} className="h-44 animate-pulse rounded-2xl bg-slate-100" />)}
              </div>
            ) : loadError ? (
              <div className="rounded-2xl bg-rose-50 px-6 py-12 text-center">
                <p className="font-bold text-rose-700">{loadError}</p>
              </div>
            ) : filteredBookings.length === 0 ? (
              <EmptyState filtered={ticketBookings.length > 0} onReset={() => { setActiveFilter('ALL'); setQuery(''); }} onBook={() => navigate('/')} />
            ) : (
              <div className="booking-list-grid grid gap-3">
                {filteredBookings.map((booking) => <BookingCard key={getId(booking)} booking={booking} onOpen={() => openDetails(booking)} />)}
              </div>
            )}
          </div>
        </div>
      </main>

      {modalOpen && <BookingDetailsModal selected={selected} details={details} error={detailError}
        paymentError={paymentError} openingCheckout={openingCheckout} onClose={closeModal} onPayAgain={resumeCheckout}
        onRequestCancellation={submitCancellation} />}
    </div>
  );
};

const SummaryCard = ({ icon: Icon, label, value, color }) => {
  const variants = {
    blue: 'bg-primary-50 text-primary-700', emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-700',
  };
  return (
    <div className="surface-card flex items-center gap-4 p-5">
      <span className={`grid h-12 w-12 place-items-center rounded-2xl ${variants[color]}`}><Icon size={23} /></span>
      <div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-0.5 text-2xl font-black text-slate-950">{value}</p></div>
    </div>
  );
};

const BookingCard = ({ booking, onOpen }) => {
  const id = getId(booking);
  const status = getStatus(booking);
  const route = getRoute(booking);
  const [from, to] = splitRoute(route);
  const travelDate = booking?.departureTime || booking?.schedule?.departureTime || getBookingDate(booking);
  return (
    <article className="booking-row-card group grid items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-soft">
      <div className="flex items-center justify-between gap-3 lg:block">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mã đặt vé</p>
          <p className="mt-0.5 text-base font-black text-slate-900">#{id}</p>
        </div>
        <div className="lg:mt-2"><StatusBadge status={status} /></div>
      </div>

      <div className="booking-route flex min-w-0 items-center gap-3 border-y border-slate-100 py-3 lg:border-y-0 lg:border-l lg:py-0 lg:pl-5">
        <div className="booking-route-stop booking-route-stop-start min-w-0 flex-1"><p className="truncate text-[11px] font-medium text-slate-400">Điểm đi</p><p className="truncate text-sm font-extrabold text-slate-900">{from}</p></div>
        <div className="booking-route-line flex w-24 shrink-0 items-center gap-1.5 text-primary-400"><span className="h-px flex-1 border-t border-dashed border-primary-200" /><BusFront size={16} /><span className="h-px flex-1 border-t border-dashed border-primary-200" /></div>
        <div className="booking-route-stop booking-route-stop-end min-w-0 flex-1 text-right"><p className="truncate text-[11px] font-medium text-slate-400">Điểm đến</p><p className="truncate text-sm font-extrabold text-slate-900">{to}</p></div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-500 lg:block lg:space-y-2">
        <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-primary-500" />{formatDate(travelDate)}</span>
        <span className="flex items-center gap-1.5"><Clock3 size={14} className="text-primary-500" />{formatTime(travelDate)}</span>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
        <div className="min-w-0"><p className="text-[10px] font-medium text-slate-400">{status === 'CANCELLED' ? 'Giá trị vé đã hủy' : 'Tổng thanh toán'}</p><p className={`whitespace-nowrap text-base font-black ${status === 'CANCELLED' ? 'text-rose-600' : 'text-primary-700'}`}>{formatCurrency(getAmount(booking))}</p></div>
        <button type="button" onClick={onOpen} className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700">
          Chi tiết <ChevronRight size={15} className="transition group-hover:translate-x-0.5" />
        </button>
      </div>
    </article>
  );
};

const EmptyState = ({ filtered, onReset, onBook }) => (
  <div className="py-14 text-center">
    <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary-50 text-primary-600"><TicketCheck size={30} /></span>
    <h2 className="mt-5 text-xl font-black text-slate-900">{filtered ? 'Không tìm thấy vé phù hợp' : 'Bạn chưa có vé nào'}</h2>
    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{filtered ? 'Hãy thử từ khóa khác hoặc xem lại tất cả trạng thái.' : 'Khám phá các tuyến đường và bắt đầu hành trình đầu tiên của bạn.'}</p>
    <button type="button" onClick={filtered ? onReset : onBook} className="btn-primary mt-6">{filtered ? 'Xóa bộ lọc' : 'Tìm chuyến ngay'} <ArrowRight size={17} /></button>
  </div>
);

const BookingDetailsModal = ({ selected, details, error, paymentError, openingCheckout, onClose, onPayAgain, onRequestCancellation }) => {
  const route = details?.schedule?.route || getRoute(selected);
  const [from, to] = splitRoute(route);
  const status = getStatus(details?.status ? details : selected);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="booking-detail-title">
      <button type="button" className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm" onClick={onClose} aria-label="Đóng chi tiết vé" />
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
          <div><p className="text-xs font-bold uppercase tracking-wider text-primary-600">Thông tin đặt vé</p><h2 id="booking-detail-title" className="mt-0.5 text-xl font-black text-slate-950">Đơn {details?.bookingCode || `#${getId(selected)}`}</h2></div>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900" aria-label="Đóng"><X size={20} /></button>
        </div>

        <div className="p-5 sm:p-7">
          {error && <div className="rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-700">{error}</div>}
          {!details && !error ? (
            <div className="space-y-4 py-4"><div className="h-28 animate-pulse rounded-2xl bg-slate-100" /><div className="h-36 animate-pulse rounded-2xl bg-slate-100" /></div>
          ) : details ? (
            <>
              <div className="rounded-2xl bg-primary-950 p-5 text-white sm:p-6">
                <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold text-primary-200">Trạng thái đơn</span><StatusBadge status={status} /></div>
                <div className="mt-5 flex items-center gap-3">
                  <div className="min-w-0 flex-1"><p className="text-xs text-slate-400">Điểm đi</p><p className="mt-1 truncate font-black">{from}</p></div>
                  <div className="flex items-center gap-2 text-primary-300"><span className="h-px w-5 bg-primary-700 sm:w-10" /><BusFront size={21} /><span className="h-px w-5 bg-primary-700 sm:w-10" /></div>
                  <div className="min-w-0 flex-1 text-right"><p className="text-xs text-slate-400">Điểm đến</p><p className="mt-1 truncate font-black">{to}</p></div>
                </div>
                <div className="mt-5 flex flex-wrap gap-4 border-t border-white/10 pt-4 text-sm text-slate-300"><span className="flex items-center gap-2"><CalendarDays size={16} />{formatDate(details.schedule?.departureTime || getBookingDate(selected))}</span><span className="flex items-center gap-2"><Clock3 size={16} />{formatTime(details.schedule?.departureTime || getBookingDate(selected))}</span></div>
              </div>

              {details.tickets?.length > 0 && <ElectronicTickets details={details} />}

              <div className={`mt-5 grid gap-4 ${details.tickets?.length ? '' : 'sm:grid-cols-2'}`}>
                <InfoCard icon={MapPin} title="Người đặt"><p className="font-bold text-slate-900">{details.user?.fullName || '-'}</p><p className="mt-1 text-sm text-slate-500">{details.user?.phone || '-'} · {details.user?.email || '-'}</p></InfoCard>
                {!details.tickets?.length && <InfoCard icon={TicketCheck} title="Ghế đã chọn"><div className="flex flex-wrap gap-2">{details.seats?.length ? details.seats.map((seat) => <span key={seat.bookingSeatId || seat.seatId || seat.seatNumber} className="grid h-9 min-w-9 place-items-center rounded-lg bg-primary-50 px-2 text-sm font-black text-primary-700">{seat.seatNumber}</span>) : <span className="text-sm text-slate-500">Chưa cập nhật</span>}</div></InfoCard>}
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 p-5">
                <div className="mb-4 flex items-center gap-2 font-extrabold text-slate-900"><WalletCards size={19} className="text-primary-600" />Chi tiết thanh toán</div>
                <PriceRow label="Tạm tính" value={details.totalAmount} /><PriceRow label="Giảm giá" value={details.discountAmount || 0} muted />
                <div className="my-3 border-t border-dashed border-slate-200" />
                <div className="flex items-end justify-between"><span className="font-bold text-slate-900">Tổng thanh toán</span><span className="text-xl font-black text-primary-700">{formatCurrency(details.finalAmount ?? details.totalAmount)}</span></div>
              </div>

              <CancellationPanel key={details.bookingId} details={details} onSubmit={onRequestCancellation} />

              {paymentError && <p role="alert" className="mt-4 text-sm text-rose-700">{paymentError}</p>}
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-slate-200 px-5 py-3 font-bold text-slate-700 hover:bg-slate-50">Đóng</button>
                {details.meta?.canPayAgain && <button type="button" onClick={onPayAgain} disabled={openingCheckout} className="btn-accent"><CreditCard size={18} />{openingCheckout ? 'Đang mở VNPay…' : 'Tiếp tục thanh toán'}</button>}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

function ElectronicTickets({ details }) {
  const tickets = [...details.tickets].sort((a, b) => (a.seatNumber || '').localeCompare(b.seatNumber || '', 'vi', { numeric: true }));
  const boardedCount = tickets.filter((ticket) => ['BOARDED', 'USED'].includes(ticket.status)).length;
  const tripStatus = details.schedule?.status;
  const tripEnded = ['ARRIVED', 'COMPLETED'].includes(tripStatus);
  const refundApproved = details.cancellationRequest?.status === 'APPROVED';

  return (
    <section className="mt-5 rounded-2xl border border-primary-100 bg-primary-50/50 p-4 sm:p-5" aria-labelledby="electronic-tickets-title">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h3 id="electronic-tickets-title" className="flex items-center gap-2 font-extrabold text-slate-900"><TicketCheck size={19} className="text-primary-600" />Vé điện tử</h3>
        {boardedCount > 0 && <p className="text-xs font-semibold text-slate-600" aria-live="polite">{boardedCount}/{tickets.length} vé đã xác nhận lên xe</p>}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {tickets.map((ticket) => {
          const waiting = BOARDABLE_TICKETS.includes(ticket.status);
          let meta = TICKET_META[ticket.status] || { label: 'Chưa cập nhật', color: 'bg-slate-100 text-slate-700' };
          if (waiting) {
            if (refundApproved) meta = { label: 'Đang xử lý hoàn tiền', color: 'bg-amber-50 text-amber-800' };
            else if (tripEnded) meta = { label: 'Hết lượt lên xe', color: 'bg-slate-100 text-slate-700' };
            else if (tripStatus === 'CANCELLED') meta = { label: 'Chuyến đã hủy', color: 'bg-rose-50 text-rose-700' };
            else meta = WAITING_TO_BOARD;
          }
          const showQr = waiting && ticket.qrCode && !refundApproved && !tripEnded && tripStatus !== 'CANCELLED'
            && details.status === 'CONFIRMED';
          return (
            <article key={ticket.ticketId} aria-label={`Vé ghế ${ticket.seatNumber}`} className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-extrabold text-slate-900">Ghế {ticket.seatNumber || '—'}</h4>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${meta.color}`}>{meta.label}</span>
              </div>
              {ticket.ticketCode && <p className="mt-1 break-all text-xs text-slate-500">{ticket.ticketCode}</p>}
              {ticket.boardedAt && <p className="mt-3 text-sm text-slate-600">Xác nhận lúc {formatTime(ticket.boardedAt)} · {formatDate(ticket.boardedAt)}</p>}
              {showQr && <div className="mt-3 border-t border-dashed border-slate-200 pt-3 text-center">
                <img className="mx-auto h-36 w-36 object-contain" src={`data:image/png;base64,${ticket.qrCode}`} alt={`Mã QR vé ghế ${ticket.seatNumber}`} />
                <p className="mt-1 text-xs text-slate-600">Đưa mã cho nhân viên khi lên xe</p>
              </div>}
            </article>
          );
        })}
      </div>
    </section>
  );
}

const cancellationStatuses = {
  REQUESTED: { title: 'Yêu cầu hủy đang chờ duyệt', description: 'Bạn có thể xem kết quả xử lý tại đây.' },
  APPROVED: { title: 'Đã duyệt, chờ hoàn tiền', description: 'Mã QR tạm ngừng sử dụng trong lúc xử lý hoàn tiền.' },
  REJECTED: { title: 'Yêu cầu hủy đã bị từ chối' },
  COMPLETED: { title: 'Đã hoàn tiền và hủy vé' },
};

const CancellationPanel = ({ details, onSubmit }) => {
  const [editing, setEditing] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const request = details.cancellationRequest;
  const status = cancellationStatuses[request?.status];
  const canRequest = details.meta?.canRequestCancellation;
  if (!status && !canRequest) return null;

  async function submit(event) {
    event.preventDefault();
    if (submitting || !reason.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(details.bookingId, reason.trim());
      setEditing(false);
      setReason('');
    } catch (error) {
      setError(error.response?.data?.detail || error.response?.data?.message || 'Không thể gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-5 rounded-2xl border border-slate-200 p-5" aria-label="Hủy vé và hoàn tiền">
      {status && <div role="status">
        <p className="font-bold text-slate-900">{status.title}</p>
        {(request.rejectionNote || status.description) && <p className="mt-1 text-sm text-slate-600">{request.rejectionNote || status.description}</p>}
        {request.status !== 'REJECTED' && <p className="mt-1 text-sm text-slate-600">Số tiền hoàn {formatCurrency(request.amount)}</p>}
      </div>}
      {canRequest && (editing ? (
        <form onSubmit={submit} className="mt-2 space-y-3">
          <label htmlFor="cancel-ticket-reason" className="block text-sm font-bold text-slate-800">Lý do hủy vé</label>
          <textarea id="cancel-ticket-reason" autoFocus required rows={3} maxLength={255} value={reason}
            onChange={(event) => setReason(event.target.value)} disabled={submitting}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900" />
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary disabled:opacity-50" disabled={submitting || !reason.trim()}>
              {submitting ? 'Đang gửi…' : 'Gửi yêu cầu'}
            </button>
            <button type="button" className="min-h-10 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50" disabled={submitting}
              onClick={() => { setEditing(false); setError(''); }}>Quay lại</button>
          </div>
        </form>
      ) : <button type="button" onClick={() => setEditing(true)}
        className="mt-2 min-h-10 rounded-xl border border-rose-200 px-3 text-sm font-bold text-rose-700 hover:bg-rose-50">
        Yêu cầu hủy vé
      </button>)}
    </section>
  );
};

const InfoCard = ({ icon: Icon, title, children }) => <div className="rounded-2xl border border-slate-200 p-5"><div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-500"><Icon size={17} className="text-primary-600" />{title}</div>{children}</div>;
const PriceRow = ({ label, value, muted }) => <div className={`mb-2 flex justify-between text-sm ${muted ? 'text-emerald-600' : 'text-slate-600'}`}><span>{label}</span><span className="font-bold">{muted && Number(value) > 0 ? '-' : ''}{formatCurrency(value)}</span></div>;

export default MyBookings;
