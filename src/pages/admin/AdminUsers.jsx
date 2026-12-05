import React, { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ fullName: '', email: '', role: 'CUSTOMER' });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/users');
      // backend returns array of users with fields: userId, fullName, email, role
      setUsers(res.data || []);
    } catch (err) {
      console.error('Error fetching users:', err.message);
      setError(err.message || 'Lỗi tải dữ liệu');
    }
    setLoading(false);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ fullName: '', email: '', role: 'CUSTOMER' });
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setForm({ fullName: u.fullName, email: u.email, role: u.role });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Bạn có chắc muốn xóa người dùng này?')) return;
    try {
      await api.delete(`/users/${id}`);
      await fetchUsers();
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('Lỗi xóa người dùng');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/users/${editing.userId}`, form);
      } else {
        // POST /api/auth/register is used for public register, but admin can create via /api/users
        await api.post('/users', form);
      }
      await fetchUsers();
    } catch (err) {
      console.error('Error saving user:', err);
      alert('Lỗi lưu dữ liệu người dùng');
    }
    setShowModal(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Quản lý người dùng & phân quyền</h1>
        </div>
        <div>
          <button onClick={openAdd} className="bg-blue-600 text-white px-4 py-2 rounded">Thêm người dùng</button>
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
              <th className="p-3 text-left">Tên</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Quyền</th>
              <th className="p-3 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {error && (
              <tr><td colSpan="4" className="p-6 text-center text-red-600">Lỗi: {error}</td></tr>
            )}
            {loading && !error ? (
              <tr><td colSpan="4" className="p-6 text-center">Đang tải...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan="4" className="p-6 text-center">Không có người dùng</td></tr>
            ) : users.map(u => (
              <tr key={u.userId} className="border-t">
                <td className="p-3">{u.fullName}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">{u.role}</td>
                <td className="p-3 text-center">
                  <button onClick={() => openEdit(u)} className="mr-2 text-blue-600">Sửa</button>
                  <button onClick={() => handleDelete(u.userId)} className="text-red-600">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded shadow p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">{editing ? 'Sửa người dùng' : 'Thêm người dùng'}</h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm">Tên</label>
                <input name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Email</label>
                <input name="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border px-3 py-2 rounded" required />
              </div>
              <div>
                <label className="block text-sm">Quyền</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full border px-3 py-2 rounded">
                  <option value="USER">USER</option>
                  <option value="STAFF">STAFF</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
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
