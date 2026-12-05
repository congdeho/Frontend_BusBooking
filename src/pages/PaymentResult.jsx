import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaClock, FaTimesCircle } from 'react-icons/fa';
import { confirmVnPay } from '../services/paymentService';
import { getBookingDetails } from '../services/bookingService';

const MAX_STATUS_CHECKS = 6;

const PaymentResult = () => {
  const navigate = useNavigate();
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

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          {loading ? (
            <p className="text-gray-600">Đang xác thực giao dịch...</p>
          ) : status === 'SUCCESS' ? (
            <>
              <FaCheckCircle className="text-green-500 text-6xl mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Thanh toán thành công</h2>
              <p className="text-gray-700">{message}</p>
            </>
          ) : status === 'PENDING' ? (
            <>
              <FaClock className="text-amber-500 text-6xl mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Đang chờ xác nhận</h2>
              <p className="text-gray-700">{message}. Hãy kiểm tra Vé của tôi trước khi thanh toán lại.</p>
            </>
          ) : (
            <>
              <FaTimesCircle className="text-red-500 text-6xl mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Thanh toán không thành công / Chưa xác thực</h2>
              <p className="text-gray-700">{message}</p>
            </>
          )}

          <div className="mt-6 flex gap-4 justify-center">
            <button onClick={() => navigate('/')} className="px-6 py-2 bg-primary-600 text-white rounded">Về trang chủ</button>
            <button onClick={() => navigate('/my-bookings')} className="px-6 py-2 border rounded">Xem vé của tôi</button>
          </div>
        </div>

        {bookingDetails && (
          <div className="mt-6 bg-white border rounded p-4">
            <h3 className="font-semibold mb-2">Chi tiết đặt vé</h3>
            <table className="w-full text-sm">
              <tbody>
                <tr><td className="py-1 font-medium">Mã đặt vé</td><td className="py-1">{bookingDetails.bookingId}</td></tr>
                <tr><td className="py-1 font-medium">Trạng thái</td><td className="py-1">{bookingDetails.status}</td></tr>
                <tr><td className="py-1 font-medium">Ngày đặt</td><td className="py-1">{bookingDetails.bookingDate ? new Date(bookingDetails.bookingDate).toLocaleString() : '-'}</td></tr>
                <tr><td className="py-1 font-medium">Tổng</td><td className="py-1">{(bookingDetails.finalAmount || bookingDetails.totalAmount)?.toLocaleString?.() ?? bookingDetails.totalAmount} VND</td></tr>
                <tr><td className="py-1 font-medium">Số ghế</td><td className="py-1">{bookingDetails.meta?.numberOfSeats ?? (bookingDetails.seats?.length ?? '-')}</td></tr>
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};

export default PaymentResult;
