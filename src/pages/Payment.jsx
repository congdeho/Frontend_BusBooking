import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaBus, FaUser, FaPhone, FaEnvelope, FaClock, FaMapMarkerAlt } from 'react-icons/fa';
import { createBooking, cancelBooking } from '../services/bookingService';
import { createCheckout } from '../services/paymentService';
import api from '../services/api';
import { getDisplayedPrice, formatVnd } from '../utils/pricing';
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, LockKeyhole, QrCode, ShieldCheck, TicketCheck, TimerReset } from 'lucide-react';

const Payment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('vnpay');
  const [timeLeft, setTimeLeft] = useState(5 * 60); // 5:00 in seconds
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Nhận dữ liệu từ location.state
  const schedule = location.state?.schedule;
  const selectedSeats = location.state?.selectedSeats || [];
  const contact = location.state?.contact || {};
  const extras = location.state?.extras || [];

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Keep formatPrice for legacy, but prefer formatVnd from pricing util for consistency
  const formatPrice = (price) => formatVnd(price);

  const calculateTotal = () => {
    const seatUnit = getDisplayedPrice(schedule);
    const seatPrice = (Number(seatUnit) || 0) * selectedSeats.length;
    const extrasPrice = extras.reduce((sum, ex) => sum + (ex.price * (ex.count || 0)), 0);
    return seatPrice + extrasPrice;
  };

  const handlePayment = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    // 1) Validate input
    if (!schedule || selectedSeats.length === 0) {
      setError('Không có dữ liệu đặt vé. Vui lòng quay lại chọn chuyến và ghế.');
      setLoading(false);
      return;
    }

    let createdBookingId = null;
    try {
      // Build booking payload according to backend contract
      let userObj = (() => {
        try { return JSON.parse(localStorage.getItem('user')) || {}; } catch { return {}; }
      })();
      let userId = userObj.userId || userObj.id || null;
      // Repair older login sessions created before userId was persisted.
      if (!userId) {
        const profileResponse = await api.get('/auth/profile');
        userObj = profileResponse?.data || {};
        userId = userObj.userId || userObj.id || null;
        if (userId) {
          localStorage.setItem('user', JSON.stringify(userObj));
          window.dispatchEvent(new Event('authChanged'));
        }
      }
      if (!userId) throw new Error('Không xác định được tài khoản đăng nhập. Vui lòng đăng nhập lại.');

      const bookingPayload = {
        userId,
        scheduleId: schedule.scheduleId || schedule.id,
        seatIds: selectedSeats.map(seat => seat.seatId || seat.id),
      };

      // 2) Create booking (PENDING)
      const bookingResp = await createBooking(bookingPayload);
      const bookingId = bookingResp?.bookingId || bookingResp?.id || bookingResp?.bookingId;
      if (!bookingId) throw new Error('Không nhận được bookingId từ backend');
      createdBookingId = bookingId;

      // The server reserves all seats and prices the booking in one transaction.
      const checkoutResp = await createCheckout(bookingId);
      const paymentUrl = checkoutResp?.paymentUrl;
      if (!paymentUrl) throw new Error('Không nhận được paymentUrl từ backend');
      // Redirect user to VNPay
      window.location.href = paymentUrl;
    } catch (err) {
      console.error('Payment flow error:', err);
      // Creating a checkout is a multi-step flow. Roll back the pending booking
      // when a later step fails so its seats do not remain reserved.
      if (createdBookingId) {
        try { await cancelBooking(createdBookingId); } catch (cleanupError) {
          console.error('Unable to rollback failed checkout booking', cleanupError);
        }
      }
      const status = err?.response?.status;
      const backendMessage = err?.response?.data?.message || err?.response?.data?.detail;
      const isGenericServerMessage = !backendMessage || backendMessage === 'Đã xảy ra lỗi hệ thống';
      setError((status >= 500 && isGenericServerMessage)
        ? 'Cổng VNPay đang tạm gián đoạn. Vui lòng kiểm tra Vé của tôi trước khi thử lại.'
        : backendMessage || err?.message || 'Lỗi trong quá trình thanh toán');
    } finally {
      setLoading(false);
    }
  };

  if (!schedule || selectedSeats.length === 0) {
    return (
      <div className="page-shell py-20 text-center">
        <div className="surface-card mx-auto max-w-lg p-10"><TicketCheck size={40} className="mx-auto text-slate-300" /><h1 className="mt-4 text-xl font-black text-slate-900">Chưa có thông tin thanh toán</h1><p className="mt-2 text-sm text-slate-500">Vui lòng quay lại chọn chuyến và ghế trước khi thanh toán.</p><button type="button" onClick={() => navigate('/schedules')} className="btn-primary mt-6"><ArrowLeft size={17} /> Chọn chuyến xe</button></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <section className="border-b border-primary-100 bg-gradient-to-r from-primary-950 via-primary-900 to-primary-700 py-7 text-white">
        <div className="page-shell flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><button type="button" onClick={() => navigate(-1)} className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary-200 hover:text-white"><ArrowLeft size={15} /> Quay lại</button><h1 className="text-3xl font-black tracking-tight">Thanh toán an toàn</h1><p className="mt-1 text-sm text-primary-100">Hoàn tất thanh toán để xác nhận hành trình của bạn.</p></div><div className="hidden items-center gap-2 text-xs font-bold md:flex"><span className="rounded-full bg-emerald-400/15 px-4 py-2 text-emerald-200">✓ Chọn chuyến</span><ArrowRight size={14} /><span className="rounded-full bg-emerald-400/15 px-4 py-2 text-emerald-200">✓ Chọn ghế</span><ArrowRight size={14} /><span className="rounded-full bg-white px-4 py-2 text-primary-700">3. Thanh toán</span></div></div>
      </section>
      <div className="page-shell py-7 sm:py-9">
        {/* Countdown Timer */}
        <div className={`mb-6 flex flex-col justify-between gap-3 rounded-2xl border px-5 py-4 shadow-sm sm:flex-row sm:items-center ${timeLeft < 60 ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-primary-100 bg-white text-slate-700'}`}>
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-50 text-primary-600"><TimerReset size={22} /></span><div><p className="font-extrabold">Giữ chỗ đang hoạt động</p><p className="text-xs text-slate-500">Hoàn tất trước khi thời gian kết thúc.</p></div></div>
          <p className="font-mono text-2xl font-black tracking-wider">{formatTime(timeLeft)}</p>
        </div>
        {error && <div className="mb-4 text-red-600 text-center">{error}</div>}
        {success && <div className="mb-4 text-green-600 text-center">{success}</div>}

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left Column - Payment Methods */}
          <div>
            {/* Trip Information */}
            <div className="surface-card mb-6 p-5 sm:p-6">
              <h2 className="mb-5 flex items-center gap-2 text-lg font-extrabold text-slate-900"><span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-50 text-primary-600"><FaBus /></span> Thông tin chuyến đi</h2>
              <div className="flex items-start gap-4 mb-4">
                <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-50 to-primary-100">
                  <FaBus className="text-blue-600 text-3xl" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-800">{schedule?.busName || 'Xe khách'}</h3>
                  <p className="text-sm text-gray-600 mb-2">{schedule?.busType || ''}</p>
                  <div className="flex items-center gap-4 text-sm">
                    <div>
                      <p className="font-semibold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                      <p className="text-gray-600">{schedule?.startPoint || schedule?.departureStation || ''}</p>
                    </div>
                    <div className="flex items-center text-gray-400">
                      <div className="w-8 border-t-2 border-dashed"></div>
                      <FaClock className="mx-1" />
                      <div className="w-8 border-t-2 border-dashed"></div>
                    </div>
                    <div>
                      <p className="font-semibold">{schedule?.arrivalTime ? new Date(schedule.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                      <p className="text-gray-600">{schedule?.endPoint || schedule?.arrivalStation || ''}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-sm text-gray-700">
                    <div className="flex items-center">
                      <FaMapMarkerAlt className="mr-1 text-primary-600" />
                      <span>{schedule?.startPoint || schedule?.departureStation || ''} → {schedule?.endPoint || schedule?.arrivalStation || ''}</span>
                    </div>
                    <span>•</span>
                    <span>Ngày {schedule?.departureTime ? new Date(schedule.departureTime).toLocaleDateString('vi-VN') : ''}</span>
                  </div>
                </div>
              </div>
              <div className="border-t pt-4">
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="text-gray-600">Ghế đã chọn:</span>
                  <span className="font-semibold text-gray-800">{selectedSeats.map(s => s.seatNumber).join(', ')}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Số lượng:</span>
                  <span className="font-semibold text-gray-800">{selectedSeats.length} ghế</span>
                </div>
              </div>
            </div>

            {/* Customer Information */}
            <div className="surface-card mb-6 p-5 sm:p-6">
              <h2 className="mb-5 text-lg font-extrabold text-slate-900">Thông tin liên hệ</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex items-center rounded-xl bg-slate-50 p-3">
                  <FaUser className="mr-3 text-primary-500" />
                  <div>
                    <p className="text-xs text-gray-500">Hành khách</p>
                    <p className="font-semibold text-gray-800">{contact.name}</p>
                  </div>
                </div>
                <div className="flex items-center rounded-xl bg-slate-50 p-3">
                  <FaPhone className="mr-3 text-primary-500" />
                  <div>
                    <p className="text-xs text-gray-500">Số điện thoại</p>
                    <p className="font-semibold text-gray-800">{contact.phone}</p>
                  </div>
                </div>
                <div className="flex items-center rounded-xl bg-slate-50 p-3">
                  <FaEnvelope className="mr-3 text-primary-500" />
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="font-semibold text-gray-800">{contact.email}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="surface-card p-5 sm:p-6">
              <h2 className="mb-5 flex items-center gap-2 border-b border-slate-100 pb-4 text-lg font-extrabold text-slate-900"><CreditCard size={20} className="text-primary-600" />
                Phương thức thanh toán
              </h2>
              
              {/* VNPay Option */}
              <div className={`overflow-hidden rounded-2xl border-2 transition ${paymentMethod === 'vnpay' ? 'border-primary-500 bg-primary-50/30' : 'border-slate-200'}`}>
                <label className="flex cursor-pointer items-center p-4 transition hover:bg-primary-50/50">
                  <input
                    type="radio"
                    name="payment"
                    value="vnpay"
                    checked={paymentMethod === 'vnpay'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mr-3 w-5 h-5 text-primary-600"
                  />
                  <div className="flex items-center flex-1">
                    <div className="mr-3 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 text-white shadow-sm">
                      <QrCode size={23} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">Thanh toán VNPAY - QR</p>
                      <p className="text-sm text-gray-600">
                        Thanh toán dễ dàng bằng ứng dụng Ngân hàng (Mobile Banking) hoặc Ví VNPAY
                      </p>
                    </div>
                  </div>
                </label>

                {/* Discount Info */}
                {paymentMethod === 'vnpay' && (
                  <div className="bg-blue-50 border-t border-blue-100 p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-blue-800"><ShieldCheck size={16} /> Giao dịch được bảo vệ</p>
                    <p className="text-xs leading-5 text-gray-600">
                      Thanh toán qua cổng VNPAY bảo mật và nhận vé điện tử ngay sau khi giao dịch thành công.
                    </p>
                  </div>
                )}
              </div>

              {/* Note */}
              <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-4">
                <p className="text-sm text-gray-700">
                  <strong>Lưu ý:</strong> Sau khi hoàn tất thanh toán, vé điện tử sẽ được gửi đến email của bạn.
                  Vui lòng kiểm tra hòm thư và làm theo hướng dẫn.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column - Payment Summary */}
          <div className="lg:col-span-1">
            <div className="surface-card sticky top-28 p-5 sm:p-6">
              <h3 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-4 text-lg font-extrabold"><TicketCheck size={20} className="text-primary-600" /> Chi tiết thanh toán</h3>
              
              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Giá vé ({selectedSeats.length} ghế)</span>
                  <span className="font-semibold">{formatPrice(getDisplayedPrice(schedule) * selectedSeats.length)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Phí dịch vụ</span>
                  <span className="font-semibold">0đ</span>
                </div>
                {extras.filter(ex => ex.count > 0).map((ex, idx) => (
                  <div key={idx} className="flex justify-between text-sm text-green-600">
                    <span>{ex.name} x {ex.count}</span>
                    <span className="font-semibold">+{formatPrice(ex.price * ex.count)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-lg font-semibold">Tổng cộng:</span>
                  <span className="text-2xl font-black text-primary-700">
                    {formatPrice(calculateTotal())}
                  </span>
                </div>
                <p className="text-xs text-gray-500 text-right">Đã bao gồm VAT</p>
              </div>

              <button
                onClick={handlePayment}
                disabled={loading || timeLeft === 0}
                className="btn-accent w-full disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LockKeyhole size={17} />
                {loading ? 'Đang xử lý...' : timeLeft === 0 ? 'Đã hết thời gian' : 'Thanh toán qua VNPAY'}
              </button>

              <p className="text-xs text-gray-500 text-center mt-4">
                Bằng việc nhấn nút Thanh toán, bạn đồng ý với{' '}
                <a href="/terms" className="text-blue-600 hover:underline">
                  Chính sách bán vé
                </a>{' '}
                và{' '}
                <a href="/privacy" className="text-blue-600 hover:underline">
                  Điều khoản thanh toán
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-6 bg-white rounded-lg shadow-md p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck size={24} className="shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-1">
                Thanh toán được mã hóa và bảo vệ
              </p>
              <p className="text-xs text-gray-600">
                BusBooking không lưu thông tin ngân hàng của bạn. Vé điện tử được xác nhận ngay khi cổng thanh toán thông báo giao dịch thành công.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
