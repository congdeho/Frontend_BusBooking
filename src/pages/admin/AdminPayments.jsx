import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { paymentStatusLabels, statusLabel } from '../../utils/statusLabels';

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetchPayments(); }, []);

  const fetchPayments = async () => {
    setLoading(true);
    try { 
      const res = await api.get('/admin/payments'); 
      setPayments(res.data || []); 
    } catch (err) { 
      console.error('Error fetching payments:', err.message);
    }
    setLoading(false);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Thanh toán & hóa đơn</h1>

      <div className="bg-white rounded shadow">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-3 text-left">ID thanh toán</th>
              <th className="p-3 text-left">Mã đặt vé</th>
              <th className="p-3 text-left">Khách hàng</th>
              <th className="p-3 text-left">Số tiền</th>
              <th className="p-3 text-left">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (<tr><td colSpan="5" className="p-6 text-center">Đang tải...</td></tr>) : payments.length === 0 ? (<tr><td colSpan="5" className="p-6 text-center">Không có giao dịch</td></tr>) : payments.map(p => (
              <tr key={p.paymentId || p.payment_id} className="border-t">
                <td className="p-3">{p.paymentId || p.payment_id}</td>
                <td className="p-3">{p.bookingId || p.booking_id}</td>
                <td className="p-3">{p.payerName || p.name || p.userName}</td>
                <td className="p-3">{p.amount?.toLocaleString?.() ?? p.amount} VND</td>
                <td className="p-3">{statusLabel(paymentStatusLabels, p.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
