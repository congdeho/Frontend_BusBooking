import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserBookings, getBookingDetails } from '../services/bookingService';

/**
 * MyBookings
 * - List bookings for current user
 * - Click a booking to load / show booking details (GET /api/bookings/{id}/details)
 */
const MyBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const user = JSON.parse(localStorage.getItem('user') || '{}') || {};
        const userId = user.userId || user.id;
        if (!userId) {
          navigate('/login');
          return;
        }
  const data = await getUserBookings(userId);
  // Sort bookings newest-first by bookingDate (fallback to createdAt/created_at)
  const safeDate = (b) => new Date(b?.bookingDate || b?.createdAt || b?.created_at || 0).getTime();
  const sorted = (data || []).slice().sort((a, b) => safeDate(b) - safeDate(a));
  setBookings(sorted);
      } catch (err) {
        console.error('Error loading bookings', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
    // eslint-disable-next-line
  }, []);

  const openDetails = async (b) => {
    setSelected(b);
    setDetails(null);
    setError(null);
    setModalOpen(true);
    try {
      const id = b.bookingId || b.booking_id || b.id;
      const d = await getBookingDetails(id);
      setDetails(d);
    } catch (err) {
      console.error('Error fetching details', err);
      setError(err?.response?.data?.message || err?.message || 'Không thể tải chi tiết đơn. Vui lòng thử lại.');
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
    setDetails(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <h1 className="text-2xl font-bold mb-4">Đơn đặt vé của tôi</h1>

        <div className="bg-white rounded shadow p-4">
          {loading ? (
            <div className="text-center py-8">Đang tải...</div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-8">Bạn chưa có đặt vé nào.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="p-3 text-left">Mã đặt vé</th>
                  <th className="p-3 text-left">Ngày</th>
                  <th className="p-3 text-left">Tuyến</th>
                  <th className="p-3 text-left">Tổng</th>
                  <th className="p-3 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.bookingId || b.booking_id || b.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => openDetails(b)}>
                    <td className="p-3">{b.bookingId || b.booking_id || b.id}</td>
                    <td className="p-3">{b.bookingDate ? new Date(b.bookingDate).toLocaleString() : '-'}</td>
                    <td className="p-3">{b.schedule?.route || b.route || '-'}</td>
                    <td className="p-3">{(b.finalAmount || b.totalAmount)?.toLocaleString?.() ?? '-' } VND</td>
                    <td className="p-3 text-center">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Modal-based details */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black opacity-40" onClick={closeModal}></div>
            <div className="relative max-w-3xl w-full bg-white rounded-lg shadow-lg overflow-auto" style={{ maxHeight: '85vh' }}>
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-semibold">Chi tiết đơn {selected?.bookingId || selected?.booking_id || selected?.id}</h3>
                <button onClick={closeModal} className="text-gray-500 hover:text-gray-800">Đóng</button>
              </div>

              <div className="p-4">
                {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded">{error}</div>}

                {!details ? (
                  <div className="text-center py-8">Đang tải chi tiết...</div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600">Người đặt</div>
                        <div className="font-semibold">{details.user?.fullName || '-'}</div>
                        <div className="text-sm text-gray-600">{details.user?.phone} • {details.user?.email}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Chuyến</div>
                        <div className="font-semibold">{details.schedule?.route}</div>
                        <div className="text-sm text-gray-600">{details.schedule?.departureTime ? new Date(details.schedule.departureTime).toLocaleString() : '-'}</div>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="text-sm text-gray-600">Ghế</div>
                      <div className="mt-2 text-sm">
                        {details.seats && details.seats.length > 0
                          ? details.seats.map(s => (
                              <span key={s.bookingSeatId} className="inline-block mr-2 mb-2 px-3 py-1 border rounded">{s.seatNumber}</span>
                            ))
                          : <span>-</span>
                        }
                      </div>
                    </div>

                    <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="text-sm text-gray-600">Tổng</div>
                        <div className="font-semibold">{(details.totalAmount)?.toLocaleString?.() ?? '-'} VND</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Giảm</div>
                        <div className="font-semibold">{(details.discountAmount)?.toLocaleString?.() ?? '0'} VND</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Thanh toán</div>
                        <div className="font-semibold">{(details.finalAmount)?.toLocaleString?.() ?? '-'} VND</div>
                      </div>
                    </div>

                    <div className="mb-4">
                      <div className="text-sm text-gray-600 mb-2">Vé</div>
                      {details.tickets && details.tickets.length > 0 ? (
                        <ul className="text-sm space-y-1">
                          {details.tickets.map(t => (
                            <li key={t.ticketId || t.id}>{t.ticketNumber || `Ghế ${t.seatNumber}`}</li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-sm text-gray-500">Chưa có vé</div>
                      )}
                    </div>

                    <div className="flex justify-end gap-3">
                      <button onClick={closeModal} className="px-4 py-2 rounded border">Đóng</button>
                      {details.meta?.canPayAgain && (
                        <button onClick={() => {
                          closeModal();
                          navigate('/payment', { state: { bookingId: details.bookingId } });
                        }} className="px-4 py-2 rounded bg-primary-600 text-white">Thanh toán lại</button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
