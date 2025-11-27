import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaBus, FaUser, FaPhone, FaEnvelope, FaClock, FaMapMarkerAlt } from 'react-icons/fa';
import { createBooking, addSeatsToBooking } from '../services/bookingService';
import { createCheckout } from '../services/paymentService';
import { getDisplayedPrice, formatVnd } from '../utils/pricing';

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

    try {
      // Build booking payload according to backend contract
      const userObj = (() => {
        try { return JSON.parse(localStorage.getItem('user')) || {}; } catch { return {}; }
      })();
      const userId = userObj.userId || userObj.id || null;

  // Use pricing util so unit price reflects vehicle type / promotions
  const unitPrice = Number(getDisplayedPrice(schedule) || schedule?.price || schedule?.basePrice || 0);
  const extrasPrice = (extras || []).reduce((s, ex) => s + (Number(ex.price || 0) * (ex.count || 0)), 0);
  const totalAmount = unitPrice * selectedSeats.length + extrasPrice;
  const discountAmount = 0; // adjust if you have promo logic
  const finalAmount = totalAmount - discountAmount;

  console.debug('[DEBUG] booking amounts:', { unitPrice, extrasPrice, totalAmount, discountAmount, finalAmount });

      const bookingPayload = {
        user: { userId },
        schedule: { scheduleId: schedule.scheduleId || schedule.id },
        totalAmount,
        discountAmount,
        finalAmount
      };

      // 2) Create booking (PENDING)
      const bookingResp = await createBooking(bookingPayload);
      const bookingId = bookingResp?.bookingId || bookingResp?.id || bookingResp?.bookingId;
      if (!bookingId) throw new Error('Không nhận được bookingId từ backend');

      // 3) Add selected seats to booking
      const seatIds = selectedSeats.map(s => s.seatId || s.id).filter(Boolean);
      if (seatIds.length > 0) {
        await addSeatsToBooking(bookingId, seatIds);
      }

      // 4) Get checkout url
      const checkoutResp = await createCheckout(bookingId);
      const paymentUrl = checkoutResp?.paymentUrl;
      if (!paymentUrl) throw new Error('Không nhận được paymentUrl từ backend');
      console.log('Payment URL:', paymentUrl);
      // Redirect user to VNPay
      window.location.href = paymentUrl;
    } catch (err) {
      console.error('Payment flow error:', err);
      setError(err?.response?.data?.message || err?.message || 'Lỗi trong quá trình thanh toán');
    } finally {
      setLoading(false);
    }
  };

  if (!schedule || selectedSeats.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-500">Không có dữ liệu đặt vé. Vui lòng quay lại chọn chuyến và ghế.</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Countdown Timer */}
        <div className="bg-primary-600 text-white text-center py-3 rounded-lg mb-6 shadow-md">
          <p className="text-sm">Thời gian thanh toán còn lại</p>
          <p className="text-2xl font-bold">{formatTime(timeLeft)}</p>
        </div>
        {error && <div className="mb-4 text-red-600 text-center">{error}</div>}
        {success && <div className="mb-4 text-green-600 text-center">{success}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Payment Methods */}
          <div className="lg:col-span-2">
            {/* Trip Information */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Thông tin chuyến đi</h2>
              <div className="flex items-start gap-4 mb-4">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg flex items-center justify-center flex-shrink-0">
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
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Thông tin liên hệ</h2>
              <div className="space-y-3">
                <div className="flex items-center">
                  <FaUser className="text-gray-400 mr-3" />
                  <div>
                    <p className="text-xs text-gray-500">Hành khách</p>
                    <p className="font-semibold text-gray-800">{contact.name}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <FaPhone className="text-gray-400 mr-3" />
                  <div>
                    <p className="text-xs text-gray-500">Số điện thoại</p>
                    <p className="font-semibold text-gray-800">{contact.phone}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <FaEnvelope className="text-gray-400 mr-3" />
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="font-semibold text-gray-800">{contact.email}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 pb-3 border-b-2 border-primary-500">
                Phương thức thanh toán
              </h2>
              
              {/* VNPay Option */}
              <div className="border rounded-lg overflow-hidden">
                <label className="flex items-center p-4 cursor-pointer hover:bg-gray-50 transition">
                  <input
                    type="radio"
                    name="payment"
                    value="vnpay"
                    checked={paymentMethod === 'vnpay'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mr-3 w-5 h-5 text-primary-600"
                  />
                  <div className="flex items-center flex-1">
                    <div className="w-12 h-12 bg-blue-600 rounded flex items-center justify-center mr-3">
                      <span className="text-white font-bold text-xs">VNPAY</span>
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
                    <p className="text-sm text-blue-800 mb-2">💡 Chuyển đi rộng được bảo vệ</p>
                    <p className="text-xs text-gray-600">
                      Chỉ áp dụng khi thanh toán tại văn phòng, chuyển nhượng vé và sử dụng dịch vụ định vị, nhắc chuyến đang có ở tài khoản
                    </p>
                  </div>
                )}
              </div>

              {/* Note */}
              <div className="mt-4 bg-yellow-50 border-l-4 border-yellow-400 p-4">
                <p className="text-sm text-gray-700">
                  <strong>Lưu ý:</strong> Sau khi hoàn tất thanh toán, vé điện tử sẽ được gửi đến email của bạn.
                  Vui lòng kiểm tra hòm thư và làm theo hướng dẫn.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column - Payment Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
              <h3 className="text-lg font-semibold mb-4 pb-3 border-b">Tổng tiền</h3>
              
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
                  <span className="text-2xl font-bold text-red-600">
                    {formatPrice(calculateTotal())}
                  </span>
                </div>
                <p className="text-xs text-gray-500 text-right">Đã bao gồm VAT</p>
              </div>

              <button
                onClick={handlePayment}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold py-3 px-6 rounded-lg transition duration-200 shadow-md hover:shadow-lg flex items-center justify-center"
              >
                <span className="mr-2">💳</span>
                Thanh toán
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
            <span className="text-2xl">🛡️</span>
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-1">
                Bạn đã chọn nhận được bảo vệ về vé đã đặt mua sẽ dễ dàng hơn
              </p>
              <p className="text-xs text-gray-600">
                Vé được đặt bằng phương pháp thanh toán Vận Chuyển đi rộng sẽ được bảo vệ bởi điểm trả của nhà xe.
                Hãy đảm bảo hay làm theo hướng dẫn khi mua dự đối mặt rủi ro.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
