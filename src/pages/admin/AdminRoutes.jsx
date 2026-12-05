import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminRoutes() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ startPoint: '', endPoint: '', distanceKm: 0, basePrice: 0 });

  useEffect(() => { fetchRoutes(); }, []);

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      // GET /api/routes
      const res = await api.get('/routes');
      setRoutes(res.data || []);
    } catch (err) {
      console.error('Error fetching routes:', err.message);
    }
    setLoading(false);
  };

  const openAdd = () => { setEditing(null); setForm({ startPoint: '', endPoint: '', distanceKm: 0, basePrice: 0 }); setShowModal(true); };
  const openEdit = (r) => { setEditing(r); setForm({ startPoint: r.startPoint, endPoint: r.endPoint, distanceKm: r.distanceKm, basePrice: r.basePrice }); setShowModal(true); };

  const handleDelete = async (id) => { if (!confirm('Xóa tuyến này?')) return; try { await api.delete(`/routes/${id}`); await fetchRoutes(); } catch (err) { console.error('Error deleting route:', err); alert('Lỗi xóa tuyến'); } };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/routes/${editing.routeId}`, form); }
      else { await api.post('/routes', form); }
      await fetchRoutes();
    } catch (err) { console.error('Error saving route:', err); alert('Lỗi lưu tuyến'); }
    setShowModal(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quản lý tuyến đường & giá vé</h1>
        </div>
        <div>
          <button onClick={openAdd} className="bg-blue-600 text-white px-4 py-2 rounded">Thêm tuyến</button>
        </div>
      </div>

      <div className="bg-white rounded shadow">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-3 text-left">Từ</th>
              <th className="p-3 text-left">Đến</th>
              <th className="p-3 text-left">Xe</th>
              <th className="p-3 text-left">Khởi hành</th>
              <th className="p-3 text-left">Giá</th>
              <th className="p-3 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="p-6 text-center">Đang tải...</td></tr>
            ) : routes.length === 0 ? (
              <tr><td colSpan="6" className="p-6 text-center">Không có tuyến</td></tr>
            ) : routes.map(r => (
              <tr key={r.routeId} className="border-t">
                <td className="p-3">{r.startPoint}</td>
                <td className="p-3">{r.endPoint}</td>
                <td className="p-3">{r.distanceKm}</td>
                <td className="p-3">{r.basePrice?.toLocaleString?.() ?? r.basePrice}</td>
                <td className="p-3 text-center">
                  <button onClick={() => openEdit(r)} className="mr-2 text-blue-600">Sửa</button>
                  <button onClick={() => handleDelete(r.routeId)} className="text-red-600">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded shadow p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">{editing ? 'Sửa tuyến' : 'Thêm tuyến'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm">Từ</label>
                <input value={form.from} onChange={e => setForm({ ...form, from: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Đến</label>
                <input value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Thời gian</label>
                <input value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} className="w-full border px-3 py-2 rounded" />
              </div>
              <div>
                <label className="block text-sm">Giá</label>
                <input type="number" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} className="w-full border px-3 py-2 rounded" />
              </div>
              <div className="flex gap-2 justify-end pt-3">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded border">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded bg-blue-600 text-white">Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
