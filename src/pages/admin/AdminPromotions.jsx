import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { promotionStatusLabels, statusLabel } from '../../utils/statusLabels';

export default function AdminPromotions() {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', code: '', discount: 0, active: true });

  useEffect(() => { fetchPromos(); }, []);

  const fetchPromos = async () => {
    setLoading(true);
    try { 
      const res = await api.get('/promotions'); 
      setPromos(res.data || []); 
    } catch (err) { 
      console.error('Error fetching promotions:', err.message);
    }
    setLoading(false);
  };

  const openAdd = () => { setEditing(null); setForm({ title: '', code: '', discount: 0, active: true }); setShowModal(true); };
  const openEdit = (p) => { setEditing(p); setForm({ title: p.title, code: p.code, discount: p.discount, active: p.active }); setShowModal(true); };

  const handleDelete = async (id) => { if (!confirm('Xóa khuyến mãi?')) return; try { await api.delete(`/promotions/${id}`); await fetchPromos(); } catch (err) { console.error('Error deleting promotion:', err); alert('Lỗi xóa khuyến mãi'); } };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/promotions/${editing.id}`, form); }
      else { await api.post('/promotions', form); }
      await fetchPromos();
    } catch (err) { console.error('Error saving promotion:', err); alert('Lỗi lưu khuyến mãi'); }
    setShowModal(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quản lý khuyến mãi</h1>
        </div>
        <div>
          <button onClick={openAdd} className="bg-blue-600 text-white px-4 py-2 rounded">Thêm khuyến mãi</button>
        </div>
      </div>

      <div className="bg-white rounded shadow">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-3 text-left">Tiêu đề</th>
              <th className="p-3 text-left">Mã</th>
              <th className="p-3 text-left">Giảm (%)</th>
              <th className="p-3 text-left">Trạng thái</th>
              <th className="p-3 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (<tr><td colSpan="5" className="p-6 text-center">Đang tải...</td></tr>) : promos.length === 0 ? (<tr><td colSpan="5" className="p-6 text-center">Không có khuyến mãi</td></tr>) : promos.map(p => (
              <tr key={p.id} className="border-t">
                <td className="p-3">{p.title}</td>
                <td className="p-3">{p.code}</td>
                <td className="p-3">{p.discount}%</td>
                <td className="p-3">{statusLabel(promotionStatusLabels, p.status ?? (p.active ? 'ACTIVE' : 'INACTIVE'))}</td>
                <td className="p-3 text-center">
                  <button onClick={() => openEdit(p)} className="mr-2 text-blue-600">Sửa</button>
                  <button onClick={() => handleDelete(p.id)} className="text-red-600">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded shadow p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">{editing ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm">Tiêu đề</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Mã</label>
                <input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Giảm (%)</label>
                <input type="number" value={form.discount} onChange={e => setForm({ ...form, discount: Number(e.target.value) })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div className="flex items-center gap-2">
                <input id="active" type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} />
                <label htmlFor="active" className="text-sm">Hoạt động</label>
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
