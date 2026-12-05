import React, { useState, useRef, useEffect } from 'react';
import { FaCalendarAlt, FaChevronLeft, FaChevronRight, FaTimes } from 'react-icons/fa';

// small date helper
const toYMD = (d) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const fromYMD = (s) => {
  if (!s) return null;
  const parts = s.split('-');
  if (parts.length !== 3) return null;
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
};

const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();

const DatePicker = ({ value, onChange, minDate, optional = false }) => {
  const today = new Date();
  const min = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const initial = fromYMD(value) || today;
  const [open, setOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(initial));
  const ref = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => {
    // if provided value changes externally, sync currentMonth
    const d = fromYMD(value);
    if (d) setCurrentMonth(startOfMonth(d));
  }, [value]);

  const selectDate = (d) => {
    if (d < min) return;
    onChange(toYMD(d));
    setOpen(false);
  };

  const renderMonth = (monthStart) => {
    const year = monthStart.getFullYear();
    const month = monthStart.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay(); // 0 (Sun) - 6
    const days = daysInMonth(year, month);
    // render calendar starting Monday — shift weekday
    const offset = (firstWeekday + 6) % 7; // shift so Monday=0

    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));

    // pad to full weeks
    while (cells.length % 7 !== 0) cells.push(null);

    return (
      <div className="w-64">
        <div className="grid grid-cols-7 gap-1 text-xs px-2 text-center text-gray-500">
          <div>Th</div><div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div>
        </div>
        <div className="grid grid-cols-7 gap-1 p-2">
          {cells.map((dt, idx) => {
            if (!dt) return <div key={idx} className="h-9"></div>;
            const disabled = dt < min;
            const selected = value && toYMD(dt) === value;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => selectDate(dt)}
                disabled={disabled}
                aria-label={dt.toLocaleDateString('vi-VN')}
                className={`h-9 w-9 rounded-lg text-sm font-medium transition ${disabled ? 'cursor-not-allowed text-slate-300' : selected ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-700 hover:bg-primary-50 hover:text-primary-700'}`}
              >
                {dt.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const displayValue = value ? (() => {
    const d = fromYMD(value);
    if (!d) return '';
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const wday = d.toLocaleDateString('vi-VN', { weekday: 'short' });
    return `${wday}, ${day}/${month}/${d.getFullYear()}`;
  })() : '';

  return (
    <div className="relative" ref={ref}>
      <label className="mb-2 block text-sm font-bold text-slate-700">Ngày đi</label>
      <div className="relative">
        <FaCalendarAlt className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-600" />
        <input
          type="text"
          readOnly
          value={displayValue}
          onClick={() => setOpen(s => !s)}
          placeholder="Chọn ngày"
          className="form-control h-12 cursor-pointer pl-11 pr-16"
          aria-expanded={open}
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {optional && value && (
            <button type="button" onClick={() => onChange('')} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Bỏ chọn ngày">
              <FaTimes size={13} />
            </button>
          )}
          <button type="button" onClick={() => { setOpen(s => !s); }} className="p-1 text-slate-400 hover:text-primary-600" aria-label="Mở lịch">
            <FaCalendarAlt />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute left-0 z-50 mt-2 flex max-w-[calc(100vw-2rem)] flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-lift sm:left-1/2 sm:-translate-x-1/2">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setCurrentMonth(m => addMonths(m, -1))} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Tháng trước"><FaChevronLeft /></button>
              <div className="text-sm font-bold text-slate-900">{currentMonth.toLocaleString('vi-VN', { month: 'long' })} {currentMonth.getFullYear()}</div>
            </div>
            <div className="flex items-center gap-2 sm:min-w-64 sm:justify-between">
              <div className="hidden text-sm font-bold text-slate-900 sm:block">{addMonths(currentMonth, 1).toLocaleString('vi-VN', { month: 'long' })} {addMonths(currentMonth, 1).getFullYear()}</div>
              <button type="button" onClick={() => setCurrentMonth(m => addMonths(m, 1))} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Tháng sau"><FaChevronRight /></button>
            </div>
          </div>

          <div className="flex gap-3 px-2">
            {renderMonth(currentMonth)}
            <div className="hidden sm:block">{renderMonth(addMonths(currentMonth, 1))}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
