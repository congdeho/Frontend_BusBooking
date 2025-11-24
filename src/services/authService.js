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
      // Ưu tiên lấy user object nếu có, nếu không build từ các trường trả về
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        // build a minimal user object from returned fields, bao gồm phone
        const user = {
          fullName: data.fullName || '',
          email: email,
          phone: data.phone || '',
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
          phone: data.phone || userData.phone || '',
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

export default {
  login,
  register,
  logout,
  isAuthenticated,
  getCurrentUser,
  updateProfile,
  changePassword
};
