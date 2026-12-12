import React, { useState, useEffect } from 'react';
import { Search, Edit2, Trash2, Plus, Filter, ChevronDown } from 'lucide-react';
import api from '../../services/api';
import { bookingStatusLabels, statusLabel } from '../../utils/statusLabels';

const editableStatuses = ['confirmed', 'pending', 'cancelled'];

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [formData, setFormData] = useState({
    customerName: '',
    email: '',
    phone: '',
    busRoute: '',
    seatNumber: '',
    status: 'confirmed'
  });

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      // Admin overview endpoint
      const res = await api.get('/admin/bookings');
      setBookings(res.data || []);
    } catch (err) {
      console.error('Error fetching bookings:', err.message);
    }
    setLoading(false);
  };

  const filteredBookings = bookings.filter(booking => {
    const name = (booking.user?.fullName || booking.userName || booking.name || '').toLowerCase()
    const email = (booking.user?.email || booking.email || '').toLowerCase()
    const matchesSearch = name.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || String(booking.status ?? '').toLowerCase() === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleAddBooking = () => {
    setEditingBooking(null);
    setFormData({ customerName: '', email: '', phone: '', busRoute: '', seatNumber: '', status: 'confirmed' });
    setShowModal(true);
  };

  const handleEditBooking = (booking) => {
    setEditingBooking(booking);
    setFormData(booking);
    setShowModal(true);
  };

  const handleDeleteBooking = (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa đặt vé này?')) {
      handleDelete(id);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/bookings/${id}`);
      await fetchBookings();
    } catch (err) {
      console.error('Error deleting booking:', err);
      alert('Lỗi xóa đặt vé');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitBooking();
  };

  const submitBooking = async () => {
    try {
      if (editingBooking) {
        await api.put(`/admin/bookings/${editingBooking.bookingId}`, formData);
      } else {
        await api.post('/bookings', formData);
      }
      await fetchBookings();
      setShowModal(false);
    } catch (err) {
      console.error('Error saving booking:', err);
      alert('Lỗi lưu đặt vé');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const getStatusBadge = (status) => {
    const colors = { CONFIRMED: 'bg-green-100 text-green-800', PENDING: 'bg-yellow-100 text-yellow-800', CANCELLED: 'bg-red-100 text-red-800', COMPLETED: 'bg-blue-100 text-blue-800' };
    const color = colors[String(status ?? '').toUpperCase()] ?? 'bg-gray-100 text-gray-700';
    return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${color}`}>{statusLabel(bookingStatusLabels, status)}</span>;
  };

  return (
    <div className="bg-gray-50 min-h-screen p-6">
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200 p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Quản lý đặt vé</h1>
        </div>

        <div className="border-b border-gray-200 p-6">
          <div className="flex gap-4 flex-wrap">
            <div className="flex-1 min-w-64 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input type="text" placeholder="Tìm kiếm theo tên hoặc email..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-3 text-gray-400 pointer-events-none" size={20} />
              <select className="pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none bg-white" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">Tất cả trạng thái</option>
                {Object.entries(bookingStatusLabels).map(([code, label]) => <option key={code} value={code.toLowerCase()}>{label}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-3 text-gray-400 pointer-events-none" size={18} />
            </div>
            <button onClick={handleAddBooking} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition font-medium">
              <Plus size={20} />
              Thêm đặt vé
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Khách hàng</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Email</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Ngày khởi hành</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Tuyến đường</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Trạng thái</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="px-6 py-12 text-center text-gray-500">Đang tải...</td></tr>
              ) : filteredBookings.length > 0 ? filteredBookings.map((booking, index) => (
                <tr key={booking.bookingId} className={`border-b border-gray-200 hover:bg-gray-50 transition ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{booking.user?.fullName || booking.userName || booking.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{booking.user?.email || booking.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{booking.schedule?.departureTime || booking.departureTime}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{booking.schedule?.route?.startPoint || booking.departure_city} → {booking.schedule?.route?.endPoint || booking.arrival_city}</td>
                  <td className="px-6 py-4 text-sm">{getStatusBadge(booking.status)}</td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => handleEditBooking(booking)} className="inline-flex items-center justify-center w-8 h-8 text-blue-600 hover:bg-blue-50 rounded transition" title="Sửa">
                        <Edit2 size={18} />
                      </button>
                      <button onClick={() => handleDeleteBooking(booking.bookingId)} className="inline-flex items-center justify-center w-8 h-8 text-red-600 hover:bg-red-50 rounded transition" title="Xóa">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                    <div className="text-lg font-medium">Không tìm thấy đặt vé</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
          <p className="text-sm text-gray-600">Hiển thị <span className="font-semibold">{filteredBookings.length}</span> trên <span className="font-semibold">{bookings.length}</span> đặt vé</p>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">{editingBooking ? '✏️ Sửa đặt vé' : '➕ Thêm đặt vé'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Tên khách <span className="text-red-500">*</span></label><input type="text" name="customerName" value={formData.customerName} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" required /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label><input type="email" name="email" value={formData.email} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" required /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Tuyến đường <span className="text-red-500">*</span></label><input type="text" name="busRoute" value={formData.busRoute} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" required /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Số ghế <span className="text-red-500">*</span></label><input type="text" name="seatNumber" value={formData.seatNumber} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" required /></div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái <span className="text-red-500">*</span></label><select name="status" value={formData.status} onChange={handleInputChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                {formData.status && !editableStatuses.includes(String(formData.status).toLowerCase()) &&
                  <option value={formData.status} disabled>{statusLabel(bookingStatusLabels, formData.status)}</option>}
                {editableStatuses.map(code => (
                  <option key={code} value={String(formData.status).toLowerCase() === code ? formData.status : code}>
                    {statusLabel(bookingStatusLabels, code)}
                  </option>
                ))}
              </select></div>
              <div className="flex gap-3 pt-4"><button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium">{editingBooking ? 'Cập nhật' : 'Thêm'}</button><button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg hover:bg-gray-300 transition font-medium">Hủy</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
