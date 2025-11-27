import React, { useEffect, useState, useRef } from 'react';
import { getDisplayedPrice, getOriginalPrice, formatVnd } from '../utils/pricing';
import { useLocation, useNavigate } from 'react-router-dom';
import SockJS from 'sockjs-client';
import { Client as StompClient } from '@stomp/stompjs';

const SEAT_STATUS = {
  AVAILABLE: 'AVAILABLE',
  BOOKED: 'BOOKED',
  SELECTED: 'SELECTED'
};

const seatColor = (status) => {
  if (status === SEAT_STATUS.BOOKED) return 'bg-gray-400 text-white cursor-not-allowed';
  if (status === SEAT_STATUS.SELECTED) return 'bg-blue-500 text-white';
  return 'bg-gray-200 text-gray-800 hover:bg-blue-100 cursor-pointer';
};

const Booking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const schedule = location.state?.schedule; // truyền từ trang Schedules
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const ws = useRef(null);

  // Lấy danh sách ghế
  useEffect(() => {
    if (!schedule?.scheduleId) return;
    setLoading(true);
    fetch(`http://localhost:8080/api/seats/schedule/${schedule.scheduleId}`)
      .then(res => res.json())
      .then(data => {
        setSeats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [schedule]);

  // Kết nối websocket khi vào trang
  // Sử dụng STOMP/SockJS để kết nối WebSocket
  useEffect(() => {
    if (!schedule?.scheduleId) return;
    const socket = new SockJS('http://localhost:8080/ws/seats');
    const stompClient = StompClient ? new StompClient({
      webSocketFactory: () => socket,
      debug: (msg) => console.log('[STOMP]', msg),
    }) : null;
    if (stompClient) {
      stompClient.onConnect = () => {
        console.log('stomp connected');
        stompClient.subscribe(`/topic/seats/${schedule.scheduleId}`, (msg) => {
          const message = JSON.parse(msg.body);
          console.log('Got seats update', message);
          if (message.scheduleId === schedule.scheduleId && Array.isArray(message.seats)) {
            setSeats(message.seats);
          }
        });
        stompClient.publish({
          destination: '/app/hold-seat',
          body: JSON.stringify({ scheduleId: schedule.scheduleId, seatId: null }),
          headers: {'content-type': 'application/json'}
        });
        console.log('sent hold-seat', JSON.stringify({ scheduleId: schedule.scheduleId, seatId: null }));
      };
      stompClient.onStompError = frame => console.error('STOMP error', frame);
      stompClient.activate();
      ws.current = stompClient;
    }
    return () => {
      if (stompClient) stompClient.deactivate();
    };
  }, [schedule]);

  // Chọn/bỏ chọn ghế
  const handleSelectSeat = (seat) => {
    if (seat.status === 'BOOKED') return;
    setSelectedSeats(prev =>
      prev.some(s => s.seatId === seat.seatId)
        ? prev.filter(s => s.seatId !== seat.seatId)
        : [...prev, seat]
    );
    // Gửi thông báo giữ ghế qua websocket (STOMP)
    if (ws.current && ws.current.publish) {
      const payload = JSON.stringify({ scheduleId: schedule.scheduleId, seatId: seat.seatId });
      ws.current.publish({
        destination: '/app/hold-seat',
        body: payload,
        headers: { 'content-type': 'application/json' }
      });
      console.log('publish /app/hold-seat', payload);
    }
  };

  // Use centralized pricing helpers so this page displays the same price as Schedules
  const displayedPrice = getDisplayedPrice(schedule);
  const originalPrice = getOriginalPrice(schedule);
  const totalPrice = (Number(displayedPrice) || 0) * selectedSeats.length;

  // Sơ đồ ghế: giả sử 4 cột, chia hàng tự động
  let seatRows = [];
  const seatsPerRow = 4;
  if (Array.isArray(seats) && seats.length > 0) {
    for (let i = 0; i < seats.length; i += seatsPerRow) {
      seatRows.push(seats.slice(i, i + seatsPerRow));
    }
  }

  // Đặt vé thực tế
  const handleBooking = async () => {
    setBookingError('');
    setBookingSuccess('');
    setBookingLoading(true);

    // Kiểm tra đăng nhập
    const token = localStorage.getItem('authToken');
    if (!token || token === 'null' || token === 'undefined' || token.length < 10) {
      setBookingLoading(false);
      setBookingError('Bạn cần đăng nhập để giữ ghế.');
      return;
    }

    // Gửi thông báo đặt ghế qua websocket cho các client khác
    if (ws.current && ws.current.publish) {
      const payload = JSON.stringify({ scheduleId: schedule.scheduleId, seatIds: selectedSeats.map(seat => seat.seatId) });
      ws.current.publish({
        destination: '/app/booked-seats',
        body: payload,
        headers: { 'content-type': 'application/json' }
      });
      console.log('publish /app/booked-seats', payload);
    }

    // Chuyển sang trang bookingConfirm, truyền thông tin chuyến xe và ghế đã chọn
    navigate('/booking-confirm', {
      state: {
        schedule,
        selectedSeats
      }
    });
    setBookingLoading(false);
  }

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-6">
        {/* Thông tin chuyến */}
        <div className="flex-1">
          <h2 className="text-2xl font-bold mb-4">Đặt vé xe</h2>
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex items-center gap-4 mb-2">
              <span className="text-blue-600 text-2xl">🚌</span>
              <div>
                <div className="font-bold text-lg">{schedule?.busName || 'Xe khách'}</div>
                <div className="text-gray-500">{schedule?.busType || ''}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm mt-2">
              <div>
                <span className="text-gray-500">Điểm đi:</span>
                <div className="font-semibold">{schedule?.startPoint || schedule?.departureStation || '--'}</div>
              </div>
              <div>
                <span className="text-gray-500">Điểm đến:</span>
                <div className="font-semibold">{schedule?.endPoint || schedule?.arrivalStation || '--'}</div>
              </div>
              <div>
                <span className="text-gray-500">Ngày đi:</span>
                <div className="font-semibold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleDateString('vi-VN') : 'null'}</div>
              </div>
              <div>
                <span className="text-gray-500">Giờ khởi hành:</span>
                <div className="font-semibold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</div>
              </div>
            </div>
          </div>
          {/* Sơ đồ ghế */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-4 font-semibold">Chọn ghế</div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gray-200 border rounded"></div>
                <span className="text-sm">Trống</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-500 border rounded"></div>
                <span className="text-sm">Đang chọn</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gray-400 border rounded"></div>
                <span className="text-sm">Đã đặt</span>
              </div>
            </div>
            {loading ? (
              <div>Đang tải sơ đồ ghế...</div>
            ) : (
              <div className="inline-block">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-center mb-2">
                    <div className="bg-gray-100 px-4 py-1 rounded font-semibold text-sm flex items-center gap-2">
                      <span role="img" aria-label="driver">🚐</span> Tài xế
                    </div>
                  </div>
                  {seatRows.map((row, idx) => (
                    <div key={idx} className="flex gap-2 justify-center">
                      {row.map(seat => {
                        const isSelected = selectedSeats.some(s => s.seatId === seat.seatId);
                        const status = seat.status === 'BOOKED'
                          ? SEAT_STATUS.BOOKED
                          : isSelected
                            ? SEAT_STATUS.SELECTED
                            : SEAT_STATUS.AVAILABLE;
                        return (
                          <button
                            key={seat.seatId}
                            className={`w-10 h-10 rounded border font-semibold ${seatColor(status)}`}
                            disabled={seat.status === 'BOOKED'}
                            onClick={() => handleSelectSeat(seat)}
                            type="button"
                          >
                            {seat.seatNumber}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Thông tin đặt vé */}
        <div className="w-full md:w-96">
          <div className="bg-white rounded-lg shadow p-6 sticky top-8">
            <div className="font-bold text-lg mb-4">Thông tin đặt vé</div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Tuyến:</span>
              <span>{schedule?.startPoint || schedule?.departureStation} — {schedule?.endPoint || schedule?.arrivalStation}</span>
            </div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Ngày đi:</span>
              <span>{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleDateString('vi-VN') : 'null'}</span>
            </div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Giờ khởi hành:</span>
              <span>{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</span>
            </div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Giá vé:</span>
              <span>{formatVnd(displayedPrice)}</span>
            </div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Ghế đã chọn:</span>
              <span>
                {selectedSeats.length > 0
                  ? selectedSeats.map(s => s.seatNumber).join(', ')
                  : 'Chưa chọn'}
              </span>
            </div>
            <div className="mb-2 flex justify-between text-sm">
              <span>Số lượng:</span>
              <span>{selectedSeats.length} ghế</span>
            </div>
            <div className="border-t my-2"></div>
            <div className="mb-4 flex justify-between font-bold text-lg">
              <span>Tổng cộng:</span>
              <span className="text-blue-600">{formatVnd(totalPrice)}</span>
            </div>
            {bookingError && (
              <div className="mb-2 text-red-600 text-sm">{bookingError}</div>
            )}
            {bookingSuccess && (
              <div className="mb-2 text-green-600 text-sm">{bookingSuccess}</div>
            )}
            <button
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2 px-4 rounded disabled:opacity-60"
              disabled={selectedSeats.length === 0 || bookingLoading}
              onClick={handleBooking}
            >
              {bookingLoading ? 'Đang đặt vé...' : 'Xác nhận đặt vé'}
            </button>
            <div className="text-xs text-gray-500 mt-2">
              Vé sẽ được gửi đến email của bạn sau khi thanh toán thành công
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Booking;
