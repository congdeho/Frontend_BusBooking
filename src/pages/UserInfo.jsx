import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MyBookings from './MyBookings'
import { getCurrentUser, updateProfile } from '../services/authService'

const Tab = ({ active, onClick, children }) => (
  <button
    className={`flex items-center gap-3 w-full text-left px-4 py-3 hover:bg-gray-50 ${active ? 'bg-white border-l-4 border-primary-600 font-semibold' : 'text-gray-700'}`}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
)

export default function UserInfo() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('info') // 'info' | 'bookings'
  const [user, setUser] = useState(null)
  const [form, setForm] = useState({ fullName: '', phone: '', dob: '', gender: '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    const u = getCurrentUser() || {}
    setUser(u)
    setForm({
      fullName: u.fullName || u.name || '',
      phone: u.phone || '',
      dob: u.dob ? new Date(u.dob).toISOString().slice(0, 10) : '',
      gender: u.gender || ''
    })
  }, [])

  const handleChange = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const handleSave = async (e) => {
    e.preventDefault()
    if (!user || !user.userId) {
      navigate('/login')
      return
    }
    setSaving(true)
    setMsg(null)
    try {
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        dob: form.dob || null,
        gender: form.gender || null
      }
      // PUT /api/auth/profile expects authenticated request and payload only
      const updated = await updateProfile(payload)
      try { localStorage.setItem('user', JSON.stringify(updated)); window.dispatchEvent(new Event('authChanged')) } catch (e) {}
      setUser(updated)
      setMsg({ type: 'success', text: 'Lưu thông tin thành công' })
    } catch (err) {
      console.error('update profile error', err)
      setMsg({ type: 'error', text: err?.response?.data?.message || err?.message || 'Lỗi khi lưu thông tin' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-gray-50 min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="mb-4 text-sm text-blue-600">
          <span className="cursor-pointer" onClick={() => navigate('/')}>Trang chủ</span> › Thông tin tài khoản
        </div>

        <div className="bg-white rounded-lg shadow grid grid-cols-1 md:grid-cols-4">
          {/* Sidebar */}
          <aside className="border-r hidden md:block p-6 bg-gray-50">
            <div className="space-y-2">
              <Tab active={tab === 'info'} onClick={() => setTab('info')}>
                <span className="text-primary-600">Thông tin tài khoản</span>
              </Tab>
              <Tab active={tab === 'bookings'} onClick={() => setTab('bookings')}>
                <span>Đơn hàng của tôi</span>
              </Tab>
            </div>
          </aside>

          {/* Mobile tabs */}
          <div className="md:hidden flex border-b bg-white">
            <button className={`flex-1 py-3 ${tab === 'info' ? 'border-b-2 border-primary-600 font-semibold' : ''}`} onClick={() => setTab('info')}>Thông tin</button>
            <button className={`flex-1 py-3 ${tab === 'bookings' ? 'border-b-2 border-primary-600 font-semibold' : ''}`} onClick={() => setTab('bookings')}>Đơn hàng</button>
          </div>

          {/* Content */}
          <main className="md:col-span-3 p-6">
            {tab === 'info' ? (
              <div>
                <h2 className="text-xl font-semibold mb-4">Thông tin tài khoản</h2>
                <p className="mb-6 text-sm text-gray-600">Bổ sung đầy đủ thông tin sẽ giúp hệ thống hỗ trợ bạn tốt hơn khi đặt vé.</p>

                {msg && (
                  <div className={`mb-4 p-3 rounded ${msg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {msg.text}
                  </div>
                )}

                <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
                  <div>
                    <label className="block text-sm font-medium mb-1">Họ và tên *</label>
                    <input value={form.fullName} onChange={e => handleChange('fullName', e.target.value)} className="w-full border px-3 py-2 rounded" required />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Số điện thoại</label>
                    <input value={form.phone} onChange={e => handleChange('phone', e.target.value)} className="w-full border px-3 py-2 rounded" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Ngày sinh</label>
                    <input type="date" value={form.dob} onChange={e => handleChange('dob', e.target.value)} className="w-full border px-3 py-2 rounded" />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Giới tính</label>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleChange('gender', 'male')} className={`flex-1 py-2 rounded ${form.gender === 'male' ? 'bg-primary-600 text-white' : 'bg-white border'}`}>Nam</button>
                      <button type="button" onClick={() => handleChange('gender', 'female')} className={`flex-1 py-2 rounded ${form.gender === 'female' ? 'bg-primary-600 text-white' : 'bg-white border'}`}>Nữ</button>
                      <button type="button" onClick={() => handleChange('gender', 'other')} className={`flex-1 py-2 rounded ${form.gender === 'other' ? 'bg-primary-600 text-white' : 'bg-white border'}`}>Khác</button>
                    </div>
                  </div>

                  <div className="pt-4 border-t mt-4">
                    <button disabled={saving} type="submit" className="px-5 py-2 bg-primary-600 text-white rounded disabled:opacity-60">
                      {saving ? 'Đang lưu...' : 'Lưu'}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-semibold mb-4">Đơn hàng của tôi</h2>
                <MyBookings />
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
