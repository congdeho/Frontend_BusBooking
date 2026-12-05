import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaUser, FaLock } from 'react-icons/fa'
import { login as doLogin, getCurrentUser, logout } from '../../services/authService'

const AdminLogin = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const resp = await doLogin(email, password)
      // authService.login stores token and user in localStorage
      const user = getCurrentUser()
      // Some backends return role inside resp or user object. Check normalized user.
      const role = (user && (user.role || user.roles || user.authorities)) || resp?.role || resp?.data?.role
      // Normalization: role could be string or array
      const hasAdmin = (() => {
        if (!role) return false
        if (Array.isArray(role)) return role.includes('ADMIN') || role.includes('ROLE_ADMIN')
        const r = String(role).toUpperCase()
        return r === 'ADMIN' || r === 'ROLE_ADMIN'
      })()

      if (!hasAdmin) {
        // If user is not admin, immediately logout and show error
        try { logout() } catch (e) {}
        setError('Tài khoản không có quyền ADMIN')
        setLoading(false)
        return
      }

      // success -> navigate to admin dashboard
      navigate('/admin')
    } catch (err) {
      console.error('Admin login error', err)
      setError(err?.response?.data?.message || err?.message || 'Đăng nhập thất bại')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 to-pink-500 p-6">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-4xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="hidden md:flex items-center justify-center bg-gray-50 p-8">
            {/* Illustration placeholder */}
            <div className="w-48 h-48 rounded-full bg-gray-100 flex items-center justify-center">
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5z" fill="#c7d2fe" />
                <path d="M2 22c0-4 4-7 10-7s10 3 10 7v1H2v-1z" fill="#e0e7ff" />
              </svg>
            </div>
          </div>

          <div className="p-8">
            <h2 className="text-2xl font-bold mb-6">Admin Login</h2>
            {error && <div className="mb-4 text-sm text-red-600">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center gap-3 border rounded px-3 py-2">
                <FaUser className="text-gray-400" />
                <input
                  className="w-full outline-none"
                  placeholder="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center gap-3 border rounded px-3 py-2">
                <FaLock className="text-gray-400" />
                <input
                  className="w-full outline-none"
                  placeholder="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded"
              >
                {loading ? 'Đang đăng nhập...' : 'LOGIN'}
              </button>
            </form>

            <div className="mt-6 text-xs text-gray-500">
              <div>Đăng nhập bằng tài khoản Admin để vào trang quản trị.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin
