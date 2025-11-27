import React, { useState, useRef, useEffect } from 'react';
import { FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';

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

const DatePicker = ({ value, onChange, minDate }) => {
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
        <div className="flex items-center justify-between px-3 py-2">
          <div className="text-sm font-semibold">{monthStart.toLocaleString('default', { month: 'long' })} {year}</div>
        </div>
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
                className={`h-9 w-9 rounded ${disabled ? 'text-gray-300' : selected ? 'bg-primary-600 text-white' : 'hover:bg-primary-100 text-gray-800'}`}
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
      <label className="block text-sm font-medium text-gray-700 mb-2">Ngày đi</label>
      <div className="relative">
        <FaCalendarAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          readOnly
          value={displayValue}
          onClick={() => setOpen(s => !s)}
          placeholder="Chọn ngày"
          className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-gray-700 cursor-pointer"
        />
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          <button type="button" onClick={() => { setOpen(s => !s); }} className="text-gray-500">
            <FaCalendarAlt />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute z-50 top-full left-1/2 transform -translate-x-1/2 mt-2 bg-white border rounded-lg shadow-lg p-3 flex flex-col gap-3 max-w-[95vw]">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setCurrentMonth(m => addMonths(m, -1))} className="p-1 text-gray-500 hover:text-gray-800"><FaChevronLeft /></button>
              <div className="text-sm font-semibold text-black">{currentMonth.toLocaleString('default', { month: 'long' })} {currentMonth.getFullYear()}</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-sm font-semibold text-black">{addMonths(currentMonth, 1).toLocaleString('default', { month: 'long' })} {addMonths(currentMonth, 1).getFullYear()}</div>
              <button type="button" onClick={() => setCurrentMonth(m => addMonths(m, 1))} className="p-1 text-gray-500 hover:text-gray-800"><FaChevronRight /></button>
            </div>
          </div>

          <div className="flex gap-3 px-2">
            {renderMonth(currentMonth)}
            {renderMonth(addMonths(currentMonth, 1))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
