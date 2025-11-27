import api from './api';

/**
 * Auth Service - Handle authentication-related API calls
 */

// Normalize user object so it always has a `userId` property if possible
const normalizeUser = (raw) => {
  if (!raw) return null;
  const user = { ...raw };
  // prefer explicit userId, then common id fields
  if (!user.userId) {
    user.userId = user.userId || user.id || user._id || user.user_id || null;
  }
  return user;
};

// Decode a JWT payload (no signature verification) to read claims like `sub` or `id`.
const decodeJwt = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payload = parts[1];
    // base64url -> base64
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(json);
  } catch (e) {
    try { console.debug('[authService] decodeJwt failed', e); } catch (e2) {}
    return null;
  }
};

// Coerce various id shapes to number when possible
const coerceUserId = (val) => {
  if (val == null) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string' && /^\d+$/.test(val)) return Number(val);
  return val; // leave as-is (could be a UUID string)
};

// User login
export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', { email, password });
    const data = response.data || {};
    // Debug: inspect auth response shape coming from backend
    try { console.debug('[authService] login response:', data); } catch (e) {}
    // Response shape may be { token, user } or { token, fullName, role }
    if (data.token) {
      localStorage.setItem('authToken', data.token);
      // Ưu tiên lấy user object nếu có, nếu không build từ các trường trả về
      if (data.user) {
        const user = normalizeUser(data.user);
        // If backend didn't include an id, try to decode it from the JWT `sub` claim
        if (!user.userId && data.token) {
          const claims = decodeJwt(data.token);
          if (claims) {
            user.userId = coerceUserId(user.userId || claims.sub || claims.userId || claims.id || null);
            try { console.debug('[authService] filled userId from token claims:', user.userId); } catch (e) {}
          }
        }
        // Debug: show normalized user that will be stored
        try { console.debug('[authService] storing user:', user); } catch (e) {}
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        // build a minimal user object from returned fields, bao gồm phone
        const user = normalizeUser({
          fullName: data.fullName || '',
          email: email,
          phone: data.phone || '',
          role: data.role || 'CUSTOMER',
        });
        // try to fill userId from token claims when backend didn't return user object
        if (!user.userId && data.token) {
          const claims = decodeJwt(data.token);
          if (claims) {
            user.userId = coerceUserId(user.userId || claims.sub || claims.userId || claims.id || null);
            try { console.debug('[authService] filled built userId from token claims:', user.userId); } catch (e) {}
          }
        }
        try { console.debug('[authService] storing built user:', user); } catch (e) {}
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
    // Debug: inspect register response shape coming from backend
    try { console.debug('[authService] register response:', data); } catch (e) {}
    // If backend returns token on register, store it
    if (data.token) {
      localStorage.setItem('authToken', data.token);
      if (data.user) {
        const user = normalizeUser(data.user);
        if (!user.userId && data.token) {
          const claims = decodeJwt(data.token);
          if (claims) {
            user.userId = coerceUserId(user.userId || claims.sub || claims.userId || claims.id || null);
            try { console.debug('[authService] filled userId from token claims (register):', user.userId); } catch (e) {}
          }
        }
        try { console.debug('[authService] storing user (register):', user); } catch (e) {}
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        const user = normalizeUser({
          fullName: data.fullName || userData.fullName || userData.name || '',
          email: data.email || userData.email || '',
          phone: data.phone || userData.phone || '',
          role: data.role || 'CUSTOMER',
        });
        if (!user.userId && data.token) {
          const claims = decodeJwt(data.token);
          if (claims) {
            user.userId = coerceUserId(user.userId || claims.sub || claims.userId || claims.id || null);
            try { console.debug('[authService] filled built userId from token claims (register):', user.userId); } catch (e) {}
          }
        }
        try { console.debug('[authService] storing built user (register):', user); } catch (e) {}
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
export const updateProfile = async (userData) => {
  try {
    // Backend contract: PUT /api/auth/profile with Authorization header
    const response = await api.put('/auth/profile', userData);
    // Expect response.data to be the updated user object
    if (response?.data) {
      localStorage.setItem('user', JSON.stringify(response.data));
      try { window.dispatchEvent(new Event('authChanged')); } catch (e) {}
    }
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
