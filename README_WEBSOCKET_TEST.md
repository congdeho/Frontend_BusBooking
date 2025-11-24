import api from './api';

/**
 * Auth Service - Handle authentication-related API calls
 */

// User login
export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', { email, password });
    const data = response.data || {};
    // Response shape may be { token, user } or { token, fullName, role }
    if (data.token) {
      localStorage.setItem('authToken', data.token);
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        // build a minimal user object from returned fields
        const user = {
          fullName: data.fullName || '',
          email: email,
          role: data.role || 'CUSTOMER',
        };
        localStorage.setItem('user', JSON.stringify(user));
      }
      // notify app about auth change
      try { window.dispatchEvent(new Event('authChanged')); } catch (e) {}
    }
    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// User registration
export const register = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    const data = response.data || {};
    // If backend returns token on register, store it
    if (data.token) {
      localStorage.setItem('authToken', data.token);
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        const user = {
          fullName: data.fullName || userData.fullName || userData.name || '',
          email: data.email || userData.email || '',
          role: data.role || 'CUSTOMER',
        };
        localStorage.setItem('user', JSON.stringify(user));
      }
      // notify app about auth change
      try { window.dispatchEvent(new Event('authChanged')); } catch (e) {}
    }
    return data;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

// User logout
export const logout = () => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('user');
  try { window.dispatchEvent(new Event('authChanged')); } catch (e) {}
  window.location.href = '/login';
};

// Check if user is authenticated
export const isAuthenticated = () => {
  return !!localStorage.getItem('authToken');
};

// Get current user
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// Update user profile
export const updateProfile = async (userId, userData) => {
  try {
    const response = await api.put(`/auth/users/${userId}`, userData);
    localStorage.setItem('user', JSON.stringify(response.data));
    return response.data;
  } catch (error) {
    console.error('Update profile error:', error);
    throw error;
  }
};

// Change password
export const changePassword = async (userId, oldPassword, newPassword) => {
  try {
    const response = await api.put(`/auth/users/${userId}/change-password`, {
      oldPassword,
      newPassword
    });
    return response.data;
  } catch (error) {
    console.error('Change password error:', error);
    throw error;
  }
};

// Hướng dẫn kiểm thử WebSocket cho chức năng chọn ghế (Tiếng Việt)

export const testWebSocket = () => {
  /**
   * 1. Kiểm thử bằng nhiều tab trình duyệt
   *
   * - Mở 2 hoặc nhiều tab trình duyệt, truy cập vào trang đặt vé cùng một chuyến xe.
   * - Khi bạn chọn ghế ở một tab, tab còn lại sẽ tự động cập nhật trạng thái ghế nếu WebSocket hoạt động đúng.
   */

  /**
   * 2. Kiểm thử bằng công cụ WebSocket client
   *
   * - Sử dụng các công cụ như [websocket.org Echo Test](https://www.websocket.org/echo.html), [Postman WebSocket], hoặc extension "Simple WebSocket Client" trên Chrome.
   * - Kết nối tới địa chỉ: `ws://localhost:8080/ws/seats`
   * - Gửi message JSON ví dụ:
   *   ```json
   *   { "type": "SUBSCRIBE", "scheduleId": 1 }
   *   ```
   * - Gửi giữ ghế:
   *   ```json
   *   { "type": "HOLD_SEAT", "scheduleId": 1, "seatId": 5 }
   *   ```
   * - Theo dõi các message trả về từ server để kiểm tra trạng thái ghế.
   */

  /**
   * 3. Kiểm thử bằng code frontend
   *
   * - Thêm log trong hàm nhận message WebSocket ở Booking.jsx:
   *   ```javascript
   *   ws.current.onmessage = (event) => {
   *     const message = JSON.parse(event.data);
   *     console.log('WebSocket message:', message);
   *     // ...existing code...
   *   };
   *   ```
   * - Khi chọn ghế, kiểm tra console xem có message cập nhật ghế trả về không.
   */

  /**
   * 4. Kiểm thử backend
   *
   * - Kiểm tra log backend khi có client kết nối, gửi giữ ghế, đặt ghế.
   * - Đảm bảo backend broadcast trạng thái mới cho tất cả client subscribe cùng chuyến.
   */

  /**
   * Lưu ý:
   * - Nếu không thấy cập nhật realtime, kiểm tra lại endpoint WebSocket, cấu hình CORS, và logic broadcast ở backend.
   * - Đảm bảo mỗi client gửi đúng scheduleId khi subscribe và khi giữ ghế.
   */
};

export default {
  login,
  register,
  logout,
  isAuthenticated,
  getCurrentUser,
  updateProfile,
  changePassword,
  testWebSocket
};