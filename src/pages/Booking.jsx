import React, { useEffect, useState, useRef } from 'react';
import { getDisplayedPrice, formatVnd } from '../utils/pricing';
import { useLocation, useNavigate } from 'react-router-dom';
import { createStompClient, getHolderId, publishHold, publishRelease, requestSeatSnapshot, HOLD_TIMEOUT_MS } from '../services/websocketService';
import api from '../services/api';
import { ArrowLeft, ArrowRight, BusFront, CalendarDays, CheckCircle2, Clock3, Info, MapPin, ShieldCheck, TicketCheck } from 'lucide-react';

const SEAT_STATUS = {
  AVAILABLE: 'AVAILABLE',
  BOOKED: 'BOOKED',
  SELECTED: 'SELECTED',
  HELD_BY_OTHER: 'HELD_BY_OTHER'
};

const SEAT_LABELS = {
  AVAILABLE: 'Còn trống',
  BOOKED: 'Đã đặt',
  SELECTED: 'Đang chọn',
  HELD_BY_OTHER: 'Đang được giữ',
};

const seatColor = (status, heldByMe) => {
  if (status === SEAT_STATUS.BOOKED) return 'border-slate-300 bg-slate-300 text-slate-500 cursor-not-allowed';
  if (heldByMe) return 'border-primary-600 bg-primary-600 text-white shadow-md shadow-primary-200';
  if (status === SEAT_STATUS.HELD_BY_OTHER) return 'border-amber-200 bg-amber-100 text-amber-700 cursor-not-allowed';
  return 'border-slate-200 bg-white text-slate-700 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 cursor-pointer';
};

const Booking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [schedule, setSchedule] = useState(() => {
    if (location.state?.schedule) return location.state.schedule;
    try { return JSON.parse(sessionStorage.getItem('activeSchedule')) || null; } catch { return null; }
  });
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [localHolds, setLocalHolds] = useState({});
  const [loading, setLoading] = useState(true);
  const [seatMapReady, setSeatMapReady] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const ws = useRef(null);
  const holderId = useRef(getHolderId());
  const selectedSeatsRef = useRef([]);
  useEffect(() => { selectedSeatsRef.current = selectedSeats; }, [selectedSeats]);
  const localHoldsRef = useRef({});
  useEffect(() => { localHoldsRef.current = localHolds; }, [localHolds]);

  useEffect(() => {
    if (schedule) sessionStorage.setItem('activeSchedule', JSON.stringify(schedule));
  }, [schedule]);

  // Older schedule responses only contained routeId. Hydrate the route details
  // so refreshing the seat page still shows the complete itinerary.
  useEffect(() => {
    if (!schedule?.routeId || (schedule.startPoint && schedule.endPoint)) return;
    api.get(`/routes/${schedule.routeId}`)
      .then(({ data }) => {
        if (!data) return;
        setSchedule((current) => current ? {
          ...current,
          routeCode: current.routeCode || data.code,
          startPoint: current.startPoint || data.startPoint,
          endPoint: current.endPoint || data.endPoint,
          departureStation: current.departureStation || data.startPoint,
          arrivalStation: current.arrivalStation || data.endPoint,
          distanceKm: current.distanceKm || data.distanceKm,
          estimatedTime: current.estimatedTime || data.estimatedTime,
        } : current);
      })
      .catch(() => setBookingError('Không thể tải đầy đủ thông tin tuyến đường.'));
  }, [schedule?.routeId, schedule?.startPoint, schedule?.endPoint]);

  const scheduleId = schedule?.scheduleId;
  useEffect(() => {
    if (!scheduleId) return;
    let active = true;
    let receivedSnapshot = false;
    let refreshTimer;
    setLoading(true);
    setSeatMapReady(false);
    setSelectedSeats([]);
    setLocalHolds({});

    api.get(`/seats/schedule/${scheduleId}`)
      .then(({ data }) => { if (active && !receivedSnapshot) setSeats(Array.isArray(data) ? data : []); })
      .catch(() => { if (active && !receivedSnapshot) setBookingError('Chưa thể tải sơ đồ ghế.'); })
      .finally(() => { if (active) setLoading(false); });

    const client = createStompClient({
      onConnect: (connection) => {
        const readSeats = (message) => {
          if (!active) return;
          const payload = JSON.parse(message.body);
          if (payload.scheduleId !== Number(scheduleId) || !Array.isArray(payload.seats)) return;
          receivedSnapshot = true;
          setSeats(payload.seats);
          setSeatMapReady(true);
          setLoading(false);
          const lostIds = selectedSeatsRef.current.filter(seat => {
            const current = payload.seats.find(item => item.seatId === seat.seatId);
            return !current || current.status === 'BOOKED' || current.status === 'BLOCKED';
          }).map(seat => seat.seatId);
          if (lostIds.length) discardSeats(lostIds, 'Một số ghế đã không còn khả dụng. Vui lòng chọn lại.');
        };

        connection.subscribe(`/topic/seats/${scheduleId}`, readSeats);
        connection.subscribe('/user/queue/seat-holds', (message) => {
          if (!active) return;
          const result = JSON.parse(message.body);
          if (result.scheduleId !== Number(scheduleId) || result.holderId !== holderId.current) return;
          if (result.failedSeatIds?.length) {
            discardSeats(result.failedSeatIds, 'Ghế vừa được chọn bởi người khác hoặc đã không còn khả dụng.');
          } else if (result.heldSeatId) {
            setLocalHolds(current => current[result.heldSeatId] ? {
              ...current,
              [result.heldSeatId]: { expiresAt: Date.now() + HOLD_TIMEOUT_MS, pending: false },
            } : current);
          }
        });
        requestSeatSnapshot(connection, scheduleId);
        clearInterval(refreshTimer);
        refreshTimer = setInterval(() => requestSeatSnapshot(connection, scheduleId), 10000);
      },
      onDisconnect: () => {
        clearInterval(refreshTimer);
        if (!active) return;
        setSeatMapReady(false);
        setSelectedSeats([]);
        setLocalHolds({});
      },
    });
    ws.current = client;

    return () => {
      active = false;
      clearInterval(refreshTimer);
      void client.deactivate();
      ws.current = null;
    };
  }, [scheduleId]);

  function discardSeats(ids, message) {
    setSelectedSeats(current => current.filter(seat => !ids.includes(seat.seatId)));
    setLocalHolds(current => Object.fromEntries(Object.entries(current).filter(([id]) => !ids.includes(Number(id)))));
    if (message) setBookingError(message);
  }

  const handleSelectSeat = (seat) => {
    const client = ws.current;
    if (!seatMapReady || !client?.connected || seat.status === 'BOOKED' || seat.status === 'BLOCKED') return;
    const isSelected = selectedSeats.some(item => item.seatId === seat.seatId);
    setBookingError('');
    if (isSelected) {
      discardSeats([seat.seatId]);
      publishRelease(client, scheduleId, seat.seatId, holderId.current);
    } else if (seat.status === 'AVAILABLE' && publishHold(client, scheduleId, seat.seatId, holderId.current)) {
      setSelectedSeats(current => [...current, seat]);
      setLocalHolds(current => ({ ...current, [seat.seatId]: { expiresAt: Date.now() + 8000, pending: true } }));
    } else {
      setBookingError('Chưa thể giữ ghế. Vui lòng thử lại.');
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const expired = Object.entries(localHoldsRef.current)
        .filter(([, hold]) => hold.expiresAt <= Date.now()).map(([id]) => Number(id));
      if (expired.length) {
        expired.forEach(id => publishRelease(ws.current, scheduleId, id, holderId.current));
        discardSeats(expired, 'Giữ ghế đã hết thời gian chờ. Vui lòng chọn lại ghế.');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [scheduleId]);

  // Use centralized pricing helpers so this page displays the same price as Schedules
  const displayedPrice = getDisplayedPrice(schedule);
  const totalPrice = (Number(displayedPrice) || 0) * selectedSeats.length;
  const canContinue = seatMapReady && selectedSeats.length > 0
    && selectedSeats.every(seat => localHolds[seat.seatId]?.pending === false);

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
    if (!canContinue) return;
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

    // Chuyển sang trang bookingConfirm, truyền thông tin chuyến xe và ghế đã chọn
    navigate('/booking-confirm', {
      state: {
        schedule,
        selectedSeats
      }
    });
    setBookingLoading(false);
  }

  if (!schedule) {
    return (
      <div className="page-shell py-20 text-center">
        <div className="surface-card mx-auto max-w-lg p-10">
          <div className="mb-3 text-4xl">🚌</div>
          <h1 className="text-xl font-black text-slate-900">Chưa có chuyến xe được chọn</h1>
          <p className="mt-2 text-sm text-slate-500">Vui lòng quay lại danh sách chuyến để tiếp tục đặt vé.</p>
          <button type="button" onClick={() => navigate('/schedules')} className="btn-primary mt-6">Tìm chuyến xe</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 pb-16">
      <section className="border-b border-primary-100 bg-gradient-to-r from-primary-950 via-primary-900 to-primary-700 py-7 text-white">
        <div className="page-shell flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div><button type="button" onClick={() => navigate('/schedules')} className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-primary-200 hover:text-white"><ArrowLeft size={15} /> Quay lại danh sách chuyến</button><h1 className="text-3xl font-black tracking-tight">Chọn ghế ngồi</h1><p className="mt-1 text-sm text-primary-100">Chọn vị trí yêu thích và giữ ghế theo thời gian thực.</p></div>
          <div className="hidden items-center gap-2 text-xs font-bold md:flex"><span className="rounded-full bg-emerald-400/15 px-4 py-2 text-emerald-200">✓ Chọn chuyến</span><ArrowRight size={14} /><span className="rounded-full bg-white px-4 py-2 text-primary-700">2. Chọn ghế</span><ArrowRight size={14} /><span className="rounded-full bg-white/10 px-4 py-2">3. Thanh toán</span></div>
        </div>
      </section>
      <div className="page-shell py-7 sm:py-9">
      <div className="hidden" aria-label="Tiến trình đặt vé">
        <span className="rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">✓ Chọn chuyến</span>
        <span className="h-px w-10 bg-primary-300" />
        <span className="rounded-full bg-primary-600 px-4 py-2 text-xs font-bold text-white">2. Chọn ghế</span>
        <span className="h-px w-10 bg-slate-300" />
        <span className="rounded-full bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-500">3. Thanh toán</span>
      </div>
      <div className="mx-auto grid max-w-6xl gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Thông tin chuyến */}
        <div className="flex-1">
          <div className="surface-card mb-6 overflow-hidden p-5 sm:p-6">
            <div className="flex items-center gap-4 mb-2">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-50 text-primary-600"><BusFront size={25} /></span>
              <div>
                <div className="font-bold text-lg">{schedule?.busName || 'Xe khách'}</div>
                <div className="text-gray-500">{schedule?.busType || ''}</div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm md:grid-cols-4">
              <div className="min-w-0">
                <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> Điểm đi</span>
                <div className="font-semibold">{schedule?.startPoint || schedule?.departureStation || '--'}</div>
              </div>
              <div>
                <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} /> Điểm đến</span>
                <div className="font-semibold">{schedule?.endPoint || schedule?.arrivalStation || '--'}</div>
              </div>
              <div>
                <span className="flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={12} /> Ngày đi</span>
                <div className="font-semibold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleDateString('vi-VN') : '--'}</div>
              </div>
              <div>
                <span className="flex items-center gap-1 text-xs text-slate-500"><Clock3 size={12} /> Khởi hành</span>
                <div className="font-semibold">{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</div>
              </div>
            </div>
          </div>
          {/* Sơ đồ ghế */}
          <div className="surface-card p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><div className="mb-1 text-xl font-extrabold text-slate-900">Sơ đồ ghế</div><p className="text-sm text-slate-500">Chạm vào ghế trống để chọn hoặc bỏ chọn.</p></div><span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"><Info size={14} /> Ghế được giữ trong 5 phút</span></div>
            <div className="my-6 flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-slate-200 bg-white"></div>
                <span className="text-sm">Còn trống</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-primary-600 bg-primary-600"></div>
                <span className="text-sm">Đang chọn</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-slate-300 bg-slate-300"></div>
                <span className="text-sm">Đã đặt hoặc đã khóa</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-md border border-amber-200 bg-amber-100"></div>
                <span className="text-sm">Đang được giữ</span>
              </div>
            </div>
            {loading ? (
              <div className="grid grid-cols-4 gap-3 py-8" aria-label="Đang tải sơ đồ ghế">{Array.from({ length: 16 }).map((_, index) => <span key={index} className="h-11 w-11 animate-pulse rounded-lg bg-slate-200" />)}</div>
            ) : (
              <div className="mx-auto max-w-md rounded-[28px] border-2 border-slate-200 bg-slate-50 p-5 shadow-inner sm:p-7">
                <div className="flex flex-col gap-3">
                  <div className="flex justify-center mb-2">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-bold text-slate-600 shadow-sm">
                      <BusFront size={17} /> Phía trước xe
                    </div>
                  </div>
                  {seatRows.map((row, idx) => (
                    <div key={idx} className="flex justify-center gap-3">
                      {row.map((seat, seatIndex) => {
                            const isSelected = selectedSeats.some(s => s.seatId === seat.seatId);
                            const heldByMe = localHolds && localHolds[seat.seatId];
                            // Determine visual status: BOOKED, HELD_BY_OTHER, SELECTED, or AVAILABLE
                            let visualStatus = SEAT_STATUS.AVAILABLE;
                            if (seat.status === 'BOOKED' || seat.status === 'BLOCKED') visualStatus = SEAT_STATUS.BOOKED;
                            else if (seat.status === 'HELD' && !heldByMe) visualStatus = SEAT_STATUS.HELD_BY_OTHER;
                            else if (heldByMe || isSelected) visualStatus = SEAT_STATUS.SELECTED;

                            const disabled = !seatMapReady || visualStatus === SEAT_STATUS.BOOKED || visualStatus === SEAT_STATUS.HELD_BY_OTHER;
                            const label = seat.status === 'BLOCKED' ? 'Đã khóa' : SEAT_LABELS[visualStatus];
                            return (
                              <button
                                key={seat.seatId}
                                className={`relative h-12 w-12 rounded-xl border-2 text-sm font-bold transition before:absolute before:left-2 before:right-2 before:top-1 before:h-1 before:rounded-full before:bg-current before:opacity-20 ${seatIndex === 2 ? 'ml-6' : ''} ${seatColor(visualStatus, !!heldByMe)}`}
                                disabled={disabled}
                                onClick={() => handleSelectSeat(seat)}
                                type="button"
                                aria-label={`Ghế ${seat.seatNumber}, ${label.toLowerCase()}`}
                                title={label}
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
        <div className="w-full">
          <div className="surface-card sticky top-28 p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-50 text-primary-600"><TicketCheck size={20} /></span><div><div className="font-extrabold text-slate-900">Tóm tắt đặt vé</div><p className="text-xs text-slate-400">Kiểm tra trước khi tiếp tục</p></div></div>
            <div className="mb-3 flex justify-between gap-4 text-sm">
              <span>Tuyến:</span>
              <span className="text-right font-bold">{schedule?.startPoint || schedule?.departureStation} → {schedule?.endPoint || schedule?.arrivalStation}</span>
            </div>
            <div className="mb-3 flex justify-between text-sm">
              <span>Ngày đi:</span>
              <span>{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleDateString('vi-VN') : 'null'}</span>
            </div>
            <div className="mb-3 flex justify-between text-sm">
              <span>Giờ khởi hành:</span>
              <span>{schedule?.departureTime ? new Date(schedule.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</span>
            </div>
            <div className="mb-3 flex justify-between text-sm">
              <span>Giá vé:</span>
              <span>{formatVnd(displayedPrice)}</span>
            </div>
            <div className="mb-3 flex justify-between text-sm">
              <span>Ghế đã chọn:</span>
              <span>
                {selectedSeats.length > 0
                  ? selectedSeats.map(s => s.seatNumber).join(', ')
                  : 'Chưa chọn'}
              </span>
            </div>
            <div className="mb-3 flex justify-between text-sm">
              <span>Số lượng:</span>
              <span>{selectedSeats.length} ghế</span>
            </div>
            <div className="my-4 border-t border-dashed border-slate-200"></div>
            <div className="mb-5 flex items-end justify-between font-bold text-lg">
              <span>Tổng cộng:</span>
              <span className="text-2xl font-black text-primary-700">{formatVnd(totalPrice)}</span>
            </div>
            {bookingError && (
              <div className="mb-2 text-red-600 text-sm">{bookingError}</div>
            )}
            {!seatMapReady && <p className="mb-2 text-sm text-slate-600" role="status">Đang kết nối giữ ghế trực tiếp…</p>}
            {bookingSuccess && (
              <div className="mb-2 text-green-600 text-sm">{bookingSuccess}</div>
            )}
            <button
              className="btn-accent w-full"
              disabled={!canContinue || bookingLoading}
              onClick={handleBooking}
            >
              {bookingLoading ? 'Đang đặt vé...' : 'Xác nhận đặt vé'}
            </button>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-700"><ShieldCheck size={17} className="mt-0.5 shrink-0" /> Vé điện tử sẽ được gửi đến email sau khi thanh toán thành công.</div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Booking;
