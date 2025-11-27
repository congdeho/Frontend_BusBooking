import React from 'react';
import { getDisplayedPrice, getOriginalPrice, formatVnd } from '../utils/pricing';
import { useLocation, useNavigate } from 'react-router-dom';
import { updateProfile } from '../services/authService';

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
  console.log('user object:', user);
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

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Column */}
          <div className="flex-1 space-y-6">
            {/* Contact Info */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-2">
              <h2 className="text-lg font-bold mb-4">Thông tin liên hệ</h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700">Tên người đi *</label>
                  <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full mt-1 px-4 py-2 border rounded-lg bg-white" required />
                  {errors.name && <div className="text-xs text-red-600 mt-1">{errors.name}</div>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Số điện thoại *</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full mt-1 px-4 py-2 border rounded-lg bg-white" required />
                  {errors.phone && <div className="text-xs text-red-600 mt-1">{errors.phone}</div>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Email *</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full mt-1 px-4 py-2 border rounded-lg bg-white" required />
                  {errors.email && <div className="text-xs text-red-600 mt-1">{errors.email}</div>}
                </div>
                {errors.submit && <div className="text-sm text-red-600 mt-2">{errors.submit}</div>}
                <div className="mt-3 bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded">
                  Thông tin đơn hàng sẽ được gửi đến số điện thoại và email bạn cung cấp.
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:w-96 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-md p-6 mb-4">
              <h2 className="text-lg font-bold mb-4">Thông tin chuyến đi</h2>
              <div className="flex items-center gap-3 mb-3">
                {schedule?.image && <img src={schedule.image} alt={schedule.busName} className="w-16 h-16 rounded object-cover" />}
                <div>
                  <div className="font-semibold">{schedule?.busName || 'Xe khách'}</div>
                  <div className="text-sm text-gray-600">{schedule?.busType || ''}</div>
                </div>
              </div>
              <div className="text-sm mb-2">
                <span className="font-semibold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleDateString('vi-VN') : ''}</span>
              </div>
              <div className="flex gap-4 text-sm mb-2">
                <div>
                  <div className="font-bold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</div>
                  <div className="text-gray-600">{schedule?.startPoint || schedule?.departureStation || ''}</div>
                </div>
                <div>
                  <div className="font-bold">{schedule?.arrivalTime ? new Date(schedule.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</div>
                  <div className="text-gray-600">{schedule?.endPoint || schedule?.arrivalStation || ''}</div>
                </div>
              </div>
              <div className="mb-2 text-sm">
                <span className="font-semibold">Ghế đã chọn:</span> {selectedSeats.length > 0 ? selectedSeats.map(s => s.seatNumber).join(', ') : 'Chưa chọn'}
              </div>
              <div className="mt-2 text-xs text-red-600">Không hoàn tiền sau khi thanh toán</div>
            </div>
            <div className="bg-white rounded-lg shadow-md p-6 mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="font-semibold">Tạm tính</span>
                <span className="text-xl font-bold text-primary-600">{formatVnd(getDisplayedPrice(schedule) * selectedSeats.length)}</span>
              </div>
            </div>
            <button
              onClick={handleContinue}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold py-3 rounded-lg transition duration-200 mt-2"
            >
              Tiếp tục
            </button>
            <div className="mt-4 text-xs text-gray-500 text-center">
              Bạn sẽ sớm nhận được biển số xe, số điện thoại tài xế và dễ dàng thay đổi điểm đón trả sau khi đặt.
            </div>
          </div>
        </div>
        {/* Confirmation Modal */}
        {showConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-40" onClick={() => setShowConfirm(false)} />
            <div className="bg-white rounded-lg shadow-lg z-10 w-full max-w-md p-6">
              <h3 className="text-lg font-semibold mb-3">Xác nhận thông tin liên hệ</h3>
              <div className="text-sm text-gray-700 mb-4">
                Vui lòng xác nhận thông tin liên hệ của bạn trước khi tiếp tục thanh toán.
              </div>
              <div className="mb-3">
                <div className="text-xs text-gray-500">Tên</div>
                <div className="font-medium">{name}</div>
              </div>
              <div className="mb-3">
                <div className="text-xs text-gray-500">Số điện thoại</div>
                <div className="font-medium">{phone}</div>
              </div>
              <div className="mb-4">
                <div className="text-xs text-gray-500">Email</div>
                <div className="font-medium">{email}</div>
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowConfirm(false)} className="px-4 py-2 rounded border">Quay lại</button>
                <button type="button" onClick={handleConfirm} disabled={savingProfile} className={`px-4 py-2 rounded bg-primary-600 text-white ${savingProfile ? 'opacity-60' : ''}`}>
                  {savingProfile ? 'Đang lưu...' : 'Xác nhận và tiếp tục'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingConfirm;