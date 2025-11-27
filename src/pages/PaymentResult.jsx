import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCheckCircle, FaTimesCircle, FaClock } from 'react-icons/fa';
import { confirmVnPay } from '../services/paymentService';
import { getBookingDetails } from '../services/bookingService';

/**
 * PaymentResult
 * - Parses VNPay return URL query params
 * - Sends them to backend (confirmVnPay) which validates secure hash and finalizes payment
 * - Displays VNPay params and backend verification result
 */
const PaymentResult = () => {
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);

  const [loading, setLoading] = useState(false);
  const [polling, setPolling] = useState(false);
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState('');
  const [backendResp, setBackendResp] = useState(null);
  const [bookingDetails, setBookingDetails] = useState(null);

  const vnpParams = Object.fromEntries(params.entries());
  // Preserve the raw query string (without leading '?') so we can forward VNPay's exact encoding
  const rawVnpQuery = window.location.search ? window.location.search.replace(/^\?/, '') : '';

  useEffect(() => {
    // If there are no params, nothing to do
    if (!params || Array.from(params.keys()).length === 0) return;

    let isMounted = true;

    const doConfirmOnce = async () => {
      setLoading(true);
      try {
        const resp = await confirmVnPay(rawVnpQuery);
        if (!isMounted) return resp;
        setBackendResp(resp || null);
        if (resp && (resp.success === true || resp.verified === true || resp.code === '00')) {
          setVerified(true);
          setMessage(resp.message || 'Xác thực thanh toán thành công');

          const bookingId = resp.bookingId || resp.data?.bookingId || resp.booking_id || resp.invoiceId || resp.invoice_id;
          if (bookingId) {
            try {
              const details = await getBookingDetails(bookingId);
              if (!isMounted) return resp;
              setBookingDetails(details);
              try { localStorage.setItem('lastBookingId', String(bookingId)); } catch (e) {}
            } catch (e) {
              console.error('Failed to load booking details', e);
            }
          }
        } else {
          // treat as failure -> fall through to polling
          throw new Error(resp?.message || 'Xác thực thanh toán thất bại');
        }
        return resp;
      } catch (err) {
        if (!isMounted) return;
        console.warn('Initial confirmVnPay failed', err);
        setBackendResp(err?.response?.data ?? null);
        setMessage('Gửi xác thực thất bại; sẽ thử lại trong nền.');
        setVerified(false);
        return Promise.reject(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const startPolling = async () => {
      setPolling(true);
      const maxAttempts = 10; // 10 attempts * 2s = 20s
      const intervalMs = 2000;
      let attempts = 0;

      return new Promise((resolve) => {
        const timer = setInterval(async () => {
          attempts += 1;
          try {
            const resp = await confirmVnPay(rawVnpQuery);
            setBackendResp(resp || null);
            if (resp && (resp.success === true || resp.verified === true || resp.code === '00')) {
              if (isMounted) {
                setVerified(true);
                setMessage(resp.message || 'Xác thực thanh toán thành công');
              }
              clearInterval(timer);
              if (isMounted) setPolling(false);
              // fetch booking details if available
              const bookingId = resp.bookingId || resp.data?.bookingId || resp.booking_id || resp.invoiceId || resp.invoice_id;
              if (bookingId) {
                try {
                  const details = await getBookingDetails(bookingId);
                  if (isMounted) setBookingDetails(details);
                  try { localStorage.setItem('lastBookingId', String(bookingId)); } catch (e) {}
                } catch (e) {
                  console.error('Failed to load booking details', e);
                }
              }
              resolve(true);
            } else {
              // not yet verified
              if (attempts >= maxAttempts) {
                clearInterval(timer);
                if (isMounted) {
                  setPolling(false);
                  setVerified(false);
                  setMessage('Không thể xác thực giao dịch sau nhiều lần thử. Vui lòng kiểm tra lại hoặc liên hệ hỗ trợ.');
                }
                resolve(false);
              }
            }
          } catch (err) {
            console.warn('Polling confirmVnPay attempt failed', attempts, err);
            // stop early only if we've exhausted attempts
            if (attempts >= maxAttempts) {
              clearInterval(timer);
              if (isMounted) {
                setPolling(false);
                setVerified(false);
                setMessage('Không thể xác thực giao dịch sau nhiều lần thử. Vui lòng kiểm tra lại hoặc liên hệ hỗ trợ.');
              }
              resolve(false);
            }
            // otherwise continue polling
          }
        }, intervalMs);
      });
    };

    (async () => {
      try {
        await doConfirmOnce();
        // success handled in doConfirmOnce
      } catch (initialErr) {
        // initial attempt failed — start background polling
        try {
          await startPolling();
        } catch (e) {
          console.error('Polling failed with error', e);
        }
      }
    })();

    return () => { isMounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // VNPay code mappings (human-friendly descriptions)
  const transactionStatusMap = {
    '00': 'Giao dịch thành công',
    '01': 'Giao dịch chưa hoàn tất',
    '02': 'Giao dịch bị lỗi',
    '04': 'Giao dịch đảo (Khách hàng đã bị trừ tiền tại Ngân hàng nhưng GD chưa thành công ở VNPAY)',
    '05': 'VNPAY đang xử lý giao dịch này (GD hoàn tiền)',
    '06': 'VNPAY đã gửi yêu cầu hoàn tiền sang Ngân Hàng (GD hoàn tiền)',
    '07': 'Giao dịch bị nghi ngờ gian lận',
    '09': 'GD Hoàn trả bị từ chối'
  };

  const responseCodeMap = {
    '00': 'Giao dịch thành công',
    '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường).',
    '09': 'Giao dịch không thành công: Thẻ/Tài khoản chưa đăng ký InternetBanking.',
    '10': 'Giao dịch không thành công: Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.',
    '11': 'Giao dịch không thành công: Đã hết hạn chờ thanh toán.',
    '12': 'Giao dịch không thành công: Thẻ/Tài khoản bị khóa.',
    '13': 'Giao dịch không thành công: Nhập sai mật khẩu xác thực giao dịch (OTP).',
    '24': 'Giao dịch không thành công: Khách hàng hủy giao dịch.',
    '51': 'Giao dịch không thành công: Tài khoản không đủ số dư.',
    '65': 'Giao dịch không thành công: Vượt quá hạn mức giao dịch trong ngày.',
    '75': 'Ngân hàng thanh toán đang bảo trì.',
    '79': 'Giao dịch không thành công: Nhập sai mật khẩu thanh toán quá số lần quy định.',
    '99': 'Lỗi khác (xem chi tiết phản hồi từ VNPAY).'
  };

  const getFriendlyVnpStatus = () => {
    const txStatus = vnpParams.vnp_TransactionStatus || vnpParams.vnp_TransactionStatus?.toString();
    const respCode = vnpParams.vnp_ResponseCode || vnpParams.vnp_ResponseCode?.toString();

    const parts = [];
    if (txStatus) {
      parts.push(`Trạng thái giao dịch: ${transactionStatusMap[txStatus] || txStatus}`);
    }
    if (respCode) {
      parts.push(`Mã phản hồi: ${responseCodeMap[respCode] || respCode}`);
    }

    return parts.join(' — ');
  };

  const formatVnpAmount = (raw) => {
    if (!raw) return '-';
    try {
      const n = Number(raw);
      const vnd = n / 100;
      return vnd.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
    } catch {
      return raw;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow p-8 text-center">
          {loading ? (
            <p className="text-gray-600">Đang xác thực giao dịch...</p>
          ) : polling ? (
            <>
              <FaClock className="text-yellow-500 text-6xl mx-auto mb-4 animate-pulse" />
              <h2 className="text-2xl font-bold mb-2">Chờ xác thực...</h2>
              <p className="text-gray-700">{message || 'Hệ thống đang chờ xác thực thanh toán. Vui lòng chờ trong giây lát.'}</p>
            </>
          ) : verified ? (
            <>
              <FaCheckCircle className="text-green-500 text-6xl mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">Thanh toán thành công</h2>
              <p className="text-gray-700">{message}</p>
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

        {/* <div className="mt-6 bg-white border rounded p-4">
          <h3 className="font-semibold mb-2">Thông tin trả về từ VNPay</h3>
          <table className="w-full text-sm">
            <tbody>
              <tr><td className="py-1 font-medium">Mã tham chiếu (vnp_TxnRef)</td><td className="py-1">{vnpParams.vnp_TxnRef || '-'}</td></tr>
              <tr><td className="py-1 font-medium">Số tiền (vnp_Amount)</td><td className="py-1">{formatVnpAmount(vnpParams.vnp_Amount)}</td></tr>
              <tr><td className="py-1 font-medium">Mã giao dịch (vnp_TransactionNo)</td><td className="py-1">{vnpParams.vnp_TransactionNo || '-'}</td></tr>
              <tr><td className="py-1 font-medium">Mã phản hồi (vnp_ResponseCode)</td><td className="py-1">{vnpParams.vnp_ResponseCode || '-'}</td></tr>
              <tr><td className="py-1 font-medium">Ngày thanh toán (vnp_PayDate)</td><td className="py-1">{vnpParams.vnp_PayDate || '-'}</td></tr>
              <tr><td className="py-1 font-medium">Order info</td><td className="py-1">{vnpParams.vnp_OrderInfo || '-'}</td></tr>
              <tr><td className="py-1 font-medium">vnp_SecureHash</td><td className="py-1 break-words">{vnpParams.vnp_SecureHash || '-'}</td></tr>
            </tbody>
          </table>

          <div className="mt-4">
            <h4 className="font-semibold mb-2">Phản hồi từ hệ thống</h4>
            {backendResp ? (
              <pre className="bg-gray-50 p-3 rounded text-sm overflow-auto">{JSON.stringify(backendResp, null, 2)}</pre>
            ) : (
              <p className="text-sm text-gray-600">Chưa có phản hồi từ server hoặc đã xảy ra lỗi.</p>
            )}
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default PaymentResult;
