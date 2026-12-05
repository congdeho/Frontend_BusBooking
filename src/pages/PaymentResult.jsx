import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight, BusFront, CalendarDays, CheckCircle2, CircleX,
  Clock3, House, LoaderCircle, ReceiptText, TicketCheck,
} from 'lucide-react';
import { confirmVnPay } from '../services/paymentService';
import { getBookingDetails } from '../services/bookingService';
import { formatVnd } from '../utils/pricing';

const MAX_STATUS_CHECKS = 6;

const RESULT_STATES = {
  LOADING: {
    icon: LoaderCircle,
    title: 'Đang xác thực giao dịch',
    description: 'BusBooking đang kiểm tra kết quả từ VNPay.',
    iconClass: 'bg-white/10 text-primary-100',
  },
  SUCCESS: {
    icon: CheckCircle2,
    title: 'Thanh toán thành công',
    description: 'Bạn có thể mở vé điện tử trong mục Vé của tôi.',
    iconClass: 'bg-emerald-400/15 text-emerald-200',
  },
  PENDING: {
    icon: Clock3,
    title: 'Đang chờ xác nhận',
    description: 'Kiểm tra trạng thái trong Vé của tôi trước khi thanh toán lại.',
    iconClass: 'bg-amber-400/15 text-amber-200',
  },
  FAILED: {
    icon: CircleX,
    title: 'Thanh toán không thành công',
    iconClass: 'bg-rose-400/15 text-rose-200',
  },
  UNVERIFIED: {
    icon: ReceiptText,
    title: 'Chưa xác thực được thanh toán',
    iconClass: 'bg-white/10 text-primary-100',
  },
};

const BOOKING_STATUS_LABELS = {
  CONFIRMED: 'Đã xác nhận',
  PENDING: 'Chờ thanh toán',
  COMPLETED: 'Đã hoàn thành',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Đã hết hạn',
};

const dateTimeFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function formatDateTime(value) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? dateTimeFormat.format(date) : '—';
}

function ResultActions({ success }) {
  return (
    <div className="grid gap-3">
      <Link to="/my-bookings" className="btn-primary">
        <TicketCheck size={18} aria-hidden="true" />
        {success ? 'Xem vé của tôi' : 'Kiểm tra vé của tôi'}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
      >
        <House size={17} aria-hidden="true" /> Về trang chủ
      </Link>
    </div>
  );
}

function BookingReceipt({ details }) {
  const { bookingId, bookingDate, status, schedule, seats, meta, payment, finalAmount, totalAmount } = details;
  const seatNumbers = (seats ?? []).filter(seat => seat.seatNumber);
  const seatCount = meta?.numberOfSeats ?? seats?.length;
  const bookingStatus = BOOKING_STATUS_LABELS[status];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)] lg:gap-6">
      <section className="surface-card overflow-hidden" aria-labelledby="booking-receipt-title">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 id="booking-receipt-title" className="flex items-center gap-2 text-lg font-extrabold text-slate-950">
            <TicketCheck size={20} className="text-primary-600" aria-hidden="true" /> Chi tiết đặt vé
          </h2>
          {bookingStatus && (
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
              {bookingStatus}
            </span>
          )}
        </div>
        <div className="p-5 sm:p-6">
          {schedule?.route && (
            <div className="flex items-start gap-4 rounded-xl bg-primary-50 p-4 sm:items-center">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-primary-700">
                <BusFront size={22} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-black text-slate-950">{schedule.route}</p>
                {schedule.departureTime && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                    <CalendarDays size={15} className="shrink-0" aria-hidden="true" />
                    Khởi hành {formatDateTime(schedule.departureTime)}
                  </p>
                )}
              </div>
            </div>
          )}
          <dl className={`grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 ${schedule?.route ? 'mt-5' : ''}`}>
            <div>
              <dt className="font-medium text-slate-500">Mã đơn</dt>
              <dd className="mt-1.5 font-extrabold text-slate-950">#{bookingId}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Thời gian đặt</dt>
              <dd className="mt-1.5 font-semibold text-slate-900">{formatDateTime(bookingDate)}</dd>
            </div>
            <div>
              <dt className="font-medium text-slate-500">Ghế đã đặt</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5 font-semibold text-slate-900">
                {seatNumbers.length > 0 ? seatNumbers.map(seat => (
                  <span key={seat.bookingSeatId ?? seat.seatNumber} className="rounded-md bg-primary-50 px-2 py-1 text-xs font-bold text-primary-700">
                    {seat.seatNumber}
                  </span>
                )) : seatCount != null ? `${seatCount} ghế` : '—'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="surface-card p-5 sm:p-6" aria-labelledby="payment-receipt-title">
        <h2 id="payment-receipt-title" className="flex items-center gap-2 text-lg font-extrabold text-slate-950">
          <ReceiptText size={20} className="text-primary-600" aria-hidden="true" /> Chi tiết thanh toán
        </h2>
        <dl className="my-5 border-y border-slate-100 py-4">
          <div className="flex items-center justify-between gap-3 text-sm">
            <dt className="text-slate-600">Phương thức</dt>
            <dd className="font-bold text-slate-900">VNPay</dd>
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <dt className="text-sm font-semibold text-slate-700">Đã thanh toán</dt>
            <dd className="text-2xl font-black tabular-nums tracking-tight text-primary-700">
              {formatVnd(finalAmount ?? payment?.amount ?? totalAmount)}
            </dd>
          </div>
        </dl>
        <ResultActions success />
      </section>
    </div>
  );
}

const PaymentResult = () => {
  const { search } = useLocation();
  const [loading, setLoading] = useState(Boolean(search));
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState('');
  const [bookingDetails, setBookingDetails] = useState(null);

  useEffect(() => {
    const callback = search.slice(1);
    setStatus(null);
    setBookingDetails(null);
    if (!new URLSearchParams(callback).has('vnp_SecureHash')) {
      setLoading(false);
      setMessage('Không tìm thấy thông tin xác nhận từ VNPay.');
      return;
    }

    const controller = new AbortController();
    let timer;
    let attempts = 0;
    setLoading(true);

    async function confirm() {
      attempts += 1;
      try {
        const result = await confirmVnPay(callback, controller.signal);
        if (controller.signal.aborted) return;
        setStatus(result.success === true ? 'SUCCESS' : result.status);
        setMessage(result.message);
        if (result.status === 'PENDING' && attempts < MAX_STATUS_CHECKS) {
          timer = setTimeout(confirm, 2000);
          return;
        }
        setLoading(false);
        if (result.success && result.bookingId && localStorage.getItem('authToken')) {
          getBookingDetails(result.bookingId)
            .then(details => { if (!controller.signal.aborted) setBookingDetails(details); })
            .catch(() => {});
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        if (attempts < 3 && (!status || status >= 500)) {
          timer = setTimeout(confirm, 1500);
        } else {
          setLoading(false);
          setMessage('Chưa nhận được kết quả từ hệ thống. Kiểm tra Vé của tôi trước khi thanh toán lại.');
        }
      }
    }
    void confirm();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [search]);

  const result = loading ? RESULT_STATES.LOADING : (RESULT_STATES[status] ?? RESULT_STATES.UNVERIFIED);
  const ResultIcon = result.icon;
  const success = status === 'SUCCESS';

  return (
    <div className="bg-slate-50 pb-16">
      <section className="border-b border-primary-100 bg-gradient-to-r from-primary-950 via-primary-900 to-primary-700 py-7 text-white sm:py-9" aria-live="polite">
        <div className="page-shell flex items-start gap-4 sm:items-center">
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl sm:h-14 sm:w-14 ${result.iconClass}`}>
            <ResultIcon size={26} className={loading ? 'motion-safe:animate-spin' : undefined} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{result.title}</h1>
            <p className="mt-1.5 text-sm text-primary-100">
              {result.description || message || 'Kiểm tra Vé của tôi để xem trạng thái giao dịch.'}
            </p>
          </div>
        </div>
      </section>
      <div className="page-shell py-7 sm:py-9">
        {success && bookingDetails ? (
          <BookingReceipt details={bookingDetails} />
        ) : !loading && (
          <div className="surface-card max-w-sm p-5 sm:p-6">
            <ResultActions success={success} />
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentResult;
