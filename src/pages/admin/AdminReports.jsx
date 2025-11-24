import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminReports() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    setLoading(true);
    try { 
      const res = await api.get('/admin/stats'); 
      setStats(res.data); 
    } catch (err) { 
      console.error('Error fetching stats:', err.message);
    }
    setLoading(false);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Báo cáo & thống kê</h1>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Doanh thu</div>
          <div className="text-2xl font-bold">{loading ? '...' : (stats ? (stats.totalRevenue || 0).toLocaleString?.() + ' VND' : '-')}</div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Số đặt vé</div>
          <div className="text-2xl font-bold">{loading ? '...' : (stats ? stats.totalBookings : '-')}</div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Tổng người dùng</div>
          <div className="text-2xl font-bold">{loading ? '...' : (stats ? stats.totalUsers : '-')}</div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <div className="text-sm text-gray-500">Tổng xe</div>
          <div className="text-2xl font-bold">{loading ? '...' : (stats ? stats.totalBuses : '-')}</div>
        </div>
      </div>
    </div>
  );
}
