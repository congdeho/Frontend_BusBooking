import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { fleetStatusLabels, statusLabel } from '../../utils/statusLabels';

export default function AdminBuses() {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ license_plate: '', bus_type: '', total_seats: 30 });

  useEffect(() => { fetchBuses(); }, []);

  const fetchBuses = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/buses');
      setBuses(res.data || []);
    } catch (err) {
      console.error('Error fetching buses:', err.message);
      setError(err.message || 'Lỗi tải dữ liệu');
    }
    setLoading(false);
  };

  const openAdd = () => { setEditing(null); setForm({ license_plate: '', bus_type: '', total_seats: 30 }); setShowModal(true); };
  const openEdit = (b) => { setEditing(b); setForm({ license_plate: b.license_plate, bus_type: b.bus_type, total_seats: b.total_seats }); setShowModal(true); };

  const handleDelete = async (id) => {
    if (!confirm('Xóa xe này?')) return;
    try { await api.delete(`/buses/${id}`); await fetchBuses(); }
    catch (err) { console.error('Error deleting bus:', err); alert('Lỗi xóa xe'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/buses/${editing.busId || editing.bus_id}`, form); }
      else { await api.post('/buses', form); }
      await fetchBuses();
    } catch (err) { console.error('Error saving bus:', err); alert('Lỗi lưu dữ liệu xe'); }
    setShowModal(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quản lý xe & tài xế</h1>
        </div>
        <div>
          <button onClick={openAdd} className="bg-blue-600 text-white px-4 py-2 rounded">Thêm xe</button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded">
          <p className="text-red-700"><strong>Lỗi:</strong> {error}</p>
          <p className="text-sm text-red-600 mt-2">Kiểm tra: bạn đã đăng nhập chưa? Token hợp lệ? Kiểm tra console browser.</p>
        </div>
      )}

      <div className="bg-white rounded shadow">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-3 text-left">Biển số</th>
              <th className="p-3 text-left">Loại</th>
              <th className="p-3 text-left">Số ghế</th>
              <th className="p-3 text-left">Trạng thái</th>
              <th className="p-3 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {error && (
              <tr><td colSpan="5" className="p-6 text-center text-red-600">Lỗi: {error}</td></tr>
            )}
            {loading && !error ? (
              <tr><td colSpan="5" className="p-6 text-center">Đang tải...</td></tr>
            ) : buses.length === 0 ? (
              <tr><td colSpan="5" className="p-6 text-center">Không có xe</td></tr>
            ) : buses.map(b => (
              <tr key={b.busId || b.bus_id} className="border-t">
                <td className="p-3">{b.license_plate}</td>
                <td className="p-3">{b.bus_type}</td>
                <td className="p-3">{b.total_seats}</td>
                <td className="p-3">{statusLabel(fleetStatusLabels, b.status)}</td>
                <td className="p-3 text-center">
                  <button onClick={() => openEdit(b)} className="mr-2 text-blue-600">Sửa</button>
                  <button onClick={() => handleDelete(b.busId || b.bus_id)} className="text-red-600">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded shadow p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">{editing ? 'Sửa xe' : 'Thêm xe'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm">Biển số</label>
                <input value={form.license_plate} onChange={e => setForm({ ...form, license_plate: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Loại xe</label>
                <input value={form.bus_type} onChange={e => setForm({ ...form, bus_type: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Số ghế</label>
                <input type="number" value={form.total_seats} onChange={e => setForm({ ...form, total_seats: Number(e.target.value) })} className="w-full border px-3 py-2 rounded" required />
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
