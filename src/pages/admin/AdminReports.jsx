import React, { useEffect, useState, useRef } from 'react'
import api from '../../services/api'
import { bookingStatusLabels, statusLabel } from '../../utils/statusLabels'
import { formatVnd } from '../../utils/pricing'

const Card = ({ title, value, hint, bg = 'bg-white' }) => (
  <div className={`rounded-lg shadow p-4 ${bg}`}>
    <div className="text-sm text-gray-500">{title}</div>
    <div className="text-2xl font-bold mt-2">{value}</div>
    {hint && <div className="text-xs text-green-500 mt-1">{hint}</div>}
  </div>
)

const COLORS = ['#60a5fa', '#34d399', '#f472b6', '#fb923c', '#a78bfa', '#f97316']

const LineChart = ({ points = [], width = 700, height = 160 }) => {
  const containerRef = useRef(null)
  const [hover, setHover] = useState({ index: null, x: 0, y: 0 })

  if (!points || points.length === 0) return <div className="text-sm text-gray-500">No data</div>
  const values = points.map(p => Number(p.value || 0))
  const dates = points.map(p => p.date)
  const max = Math.max(...values) || 1
  const min = Math.min(...values)
  const pad = 7 // changed padding per request
  const chartW = width - pad * 2
  const chartH = height - pad * 2

  const scaleX = (i) => pad + (i / (values.length - 1 || 1)) * chartW
  const scaleY = (v) => pad + (1 - (v - min) / (max - min || 1)) * chartH

  const path = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(i).toFixed(2)} ${scaleY(v).toFixed(2)}`).join(' ')
  const areaPath = path + ` L ${pad + chartW} ${pad + chartH} L ${pad} ${pad + chartH} Z`

  const handleEnter = (e, i) => {
    const rect = containerRef.current?.getBoundingClientRect()
    const x = rect ? e.clientX - rect.left : 0
    const y = rect ? e.clientY - rect.top : 0
    setHover({ index: i, x, y })
  }
  const handleLeave = () => setHover({ index: null, x: 0, y: 0 })

  return (
    <div ref={containerRef} className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" onMouseLeave={handleLeave}>
        <defs>
          <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#g1)" />
        <path d={path} fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {values.map((v, i) => (
          <circle
            key={i}
            cx={scaleX(i)}
            cy={scaleY(v)}
            r={4}
            fill="#fff"
            stroke="#2563eb"
            onMouseEnter={(e) => handleEnter(e, i)}
            onFocus={(e) => handleEnter(e, i)}
          />
        ))}
        {dates.map((d, i) => (
          i % Math.ceil(dates.length / 6) === 0 && (
            <text key={i} x={scaleX(i)} y={height - 2} fontSize="10" fill="#6b7280" textAnchor="middle">
              {new Date(d).toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' })}
            </text>
          )
        ))}
      </svg>

      {hover.index !== null && hover.index >= 0 && (
        <div
          className="absolute pointer-events-none bg-black text-white text-xs rounded px-2 py-1"
          style={{ left: Math.min(hover.x + 8, (containerRef.current?.clientWidth || width) - 80), top: Math.max(hover.y - 36, 4) }}
        >
          {formatVnd(values[hover.index])}
        </div>
      )}
    </div>
  )
}

const Donut = ({ data = [], size = 160 }) => {
  const total = data.reduce((s, d) => s + (Number(d.count || 0)), 0) || 1
  let start = 0
  const cx = size / 2, cy = size / 2, r = size / 2 - 10

  const arcs = data.map((d, i) => {
    const percent = (Number(d.count || 0)) / total
    const end = start + percent
    const large = percent > 0.5 ? 1 : 0
    const sx = cx + r * Math.cos(2 * Math.PI * start - Math.PI / 2)
    const sy = cy + r * Math.sin(2 * Math.PI * start - Math.PI / 2)
    const ex = cx + r * Math.cos(2 * Math.PI * end - Math.PI / 2)
    const ey = cy + r * Math.sin(2 * Math.PI * end - Math.PI / 2)
    const dAttr = `M ${cx} ${cy} L ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${ex} ${ey} Z`
    start = end
    return { path: dAttr, label: d.busType, percent: percent * 100, color: COLORS[i % COLORS.length], count: d.count }
  })

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {arcs.map((a, idx) => <path key={idx} d={a.path} fill={a.color} stroke="#fff" />)}
        <circle cx={cx} cy={cy} r={r * 0.5} fill="#fff" />
      </svg>
      <div className="text-sm">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 mb-2">
            <span style={{ background: COLORS[i % COLORS.length] }} className="w-3 h-3 rounded-sm inline-block" />
            <div>
              <div className="font-medium">{d.busType}</div>
              <div className="text-xs text-gray-500">{d.count} — {Number(d.percent).toFixed(1)}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminReports() {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchOverview = async () => {
      setLoading(true)
      try {
        const res = await api.get('/admin/overview')
        setOverview(res.data)
      } catch (err) {
        console.error('Error fetching overview', err)
        setError(err?.response?.data?.message || err?.message || 'Lỗi tải dữ liệu')
      } finally {
        setLoading(false)
      }
    }
    fetchOverview()
  }, [])

  if (loading) return <div className="p-6">Đang tải...</div>
  if (error) return <div className="p-6 text-red-600">Lỗi: {error}</div>
  if (!overview) return <div className="p-6 text-gray-600">Không có dữ liệu</div>

  const { stats = {}, totalRevenue = 0, revenueTimeSeries = [], busTypeDistribution = [], topSchedules = [], recentUsers = [], recentBookings = [] } = overview

  // take the latest 7 days for the sales overview chart (ensure sorted by date)
  const revenueSeriesSorted = (revenueTimeSeries || []).slice().sort((a, b) => new Date(a.date) - new Date(b.date))
  const revenueLast7 = revenueSeriesSorted.slice(-7)

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card title="Doanh thu" value={formatVnd(totalRevenue)} hint="Doanh thu 30 ngày" bg="bg-white" />
        <Card title="Số vé đã đặt" value={stats.totalTickets ?? '-'} bg="bg-white" />
        <Card title="Số người dùng" value={stats.totalUsers ?? '-'} bg="bg-white" />
        <Card title="Tổng xe" value={stats.totalBuses ?? '-'} bg="bg-white" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-4">
          <h3 className="font-semibold mb-2">Sales Overview</h3>
          <div className="text-xs text-gray-500 mb-3">Doanh thu theo ngày (7 ngày gần nhất)</div>
          <LineChart points={revenueLast7} />
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="font-semibold mb-2">Bus Type Distribution</h3>
          <Donut data={busTypeDistribution} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-4">
          <h3 className="font-semibold mb-3">Top schedules by revenue</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500">
                <th className="py-2">Route</th>
                <th className="py-2">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topSchedules.map(ts => (
                <tr key={ts.scheduleId} className="border-t">
                  <td className="py-2">{ts.route}</td>
                  <td className="py-2 font-semibold">{formatVnd(ts.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="font-semibold mb-3">Recent users</h3>
          <ul className="text-sm">
            {recentUsers.map(u => (
              <li key={u.userId} className="py-2 border-b">
                <div className="font-medium">{u.fullName}</div>
                <div className="text-xs text-gray-500">{u.email} • {u.phone}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 bg-white rounded-lg shadow p-4">
        <h3 className="font-semibold mb-3">Recent bookings</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-gray-500">
              <tr>
                <th className="py-2 text-left">Mã</th>
                <th className="py-2 text-left">Khách hàng</th>
                <th className="py-2 text-left">Ngày</th>
                <th className="py-2 text-right">Tổng</th>
                <th className="py-2 text-left">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map(b => (
                <tr key={b.bookingId} className="border-t">
                  <td className="py-2">{b.bookingId}</td>
                  <td className="py-2">{b.userName || b.user?.fullName || '-'}</td>
                  <td className="py-2">{b.bookingDate ? new Date(b.bookingDate).toLocaleString() : '-'}</td>
                  <td className="py-2 text-right font-semibold">{formatVnd(b.finalAmount)}</td>
                  <td className="py-2">{statusLabel(bookingStatusLabels, b.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
