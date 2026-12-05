// Centralized Google Identity Services initialization
// Provides resilient initialization and diagnostic logging to avoid 'Missing required parameter: client_id'.
import axios from 'axios'
import api from './api'

let initialized = false;
let initializing = false;
let initError = null;
let storedClientId = null;
let storedCallback = null;
let renderAttempted = false;

function waitForGoogleGlobal(timeoutMs = 5000, intervalMs = 50) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = setInterval(() => {
      if (window.google && window.google.accounts && window.google.accounts.id) {
        clearInterval(timer);
        resolve(true);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        reject(new Error('Google Identity script not loaded within timeout')); 
      }
    }, intervalMs);
  });
}

export async function ensureGoogleInitialized(clientId, callback, options = {}) {
  storedCallback = callback;
  if (initialized) return { ok: true, clientId: storedClientId };
  if (initializing) {
    // Wait until current init finishes
    return new Promise((resolve) => {
      const check = setInterval(() => {
        if (initialized || initError) {
          clearInterval(check);
          resolve({ ok: initialized, clientId: storedClientId, error: initError });
        }
      }, 50);
    });
  }
  initializing = true;
  initError = null;
  storedClientId = (clientId || '').trim();

  if (!storedClientId) {
    initError = new Error('Client ID is empty or undefined. Set VITE_GOOGLE_CLIENT_ID in .env and restart dev server.');
    initializing = false;
    console.error('[GIS] Initialization failed:', initError.message);
    return { ok: false, error: initError };
  }

  try {
    await waitForGoogleGlobal(options.timeoutMs || 5000);
    window.google.accounts.id.initialize({
      client_id: storedClientId,
      callback: (response) => storedCallback?.(response),
      itp_support: true,
      auto_select: false,
      ...options.extraParams,
    });
    initialized = true;
    initializing = false;
    console.info('[GIS] Initialized successfully with client_id:', storedClientId);
    return { ok: true, clientId: storedClientId };
  } catch (err) {
    initError = err;
    initializing = false;
    console.error('[GIS] Initialization error:', err);
    return { ok: false, error: err };
  }
}

export function promptGoogle() {
  if (!initialized) {
    console.warn('[GIS] promptGoogle called before initialization. Attempting fallback prompt if API present.');
  }
  if (window.google?.accounts?.id) {
    try {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed()) {
          console.warn('[GIS] Prompt not displayed:', notification.getNotDisplayedReason());
        }
        if (notification.isSkippedMoment()) {
          console.warn('[GIS] Prompt skipped:', notification.getSkippedReason());
        }
        if (notification.isDismissedMoment()) {
          console.warn('[GIS] Prompt dismissed:', notification.getDismissedReason());
        }
      });
    } catch (e) {
      console.error('[GIS] Error invoking prompt:', e);
    }
  } else {
    console.error('[GIS] Google Identity API not available when promptGoogle invoked.');
  }
}

export function getGoogleInitState() {
  return { initialized, initializing, initError, clientId: storedClientId };
}

// Render official Google button as an alternative flow (can surface different internal states than manual prompt)
export function renderGoogleButton(mountId, options = {}) {
  if (!window.google?.accounts?.id) {
    console.warn('[GIS] renderGoogleButton called before API ready');
    return false;
  }
  const el = document.getElementById(mountId);
  if (!el) {
    console.warn('[GIS] renderGoogleButton mount element not found:', mountId);
    return false;
  }
  try {
    window.google.accounts.id.renderButton(el, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      ...options,
    });
    renderAttempted = true;
    console.info('[GIS] renderButton executed on #' + mountId);
    return true;
  } catch (e) {
    console.error('[GIS] renderButton error:', e);
    return false;
  }
}

export function getGoogleRenderState() {
  return { renderAttempted };
}

// Process a raw Google credential response: post idToken to backend, save token/user, set axios header
export async function processGoogleCredential(response, { onSuccess, onError } = {}) {
  try {
    const idToken = response?.credential
    if (!idToken) {
      throw new Error('Missing idToken in Google response')
    }
    const res = await api.post('/auth/google', { idToken })
    const data = res.data || {}
    const token = data.token
    const { token: _nestedToken, ...rawUser } = data.user || data
    const user = {
      ...rawUser,
      userId: rawUser.userId || rawUser.id || null,
      email: rawUser.email || '',
      fullName: rawUser.fullName || rawUser.name || '',
      phone: rawUser.phone || '',
      role: rawUser.role || 'CUSTOMER',
    }
    if (!token) throw new Error('Backend không trả về access token')
    localStorage.setItem('authToken', token)
    localStorage.setItem('user', JSON.stringify(user))
    axios.defaults.headers.common.Authorization = `Bearer ${token}`
    window.dispatchEvent(new Event('authChanged'))
    onSuccess?.(user)
    return { ok: true, user }
  } catch (err) {
    const status = err?.response?.status
    const serverMessage = err?.response?.data?.error || err?.response?.data?.detail || err?.response?.data?.message
    const msg = serverMessage
      || (status === 403 ? 'Backend đã từ chối yêu cầu đăng nhập Google. Vui lòng kiểm tra cấu hình Google Client ID.' : null)
      || err?.message
      || 'Đăng nhập Google thất bại'
    if (onError) onError(msg)
    console.error('[GIS] processGoogleCredential error:', msg)
    return { ok: false, error: msg }
  }
}

// Convenience login function that initializes and prompts the Google One Tap/Button flow
export async function loginWithGoogle({ onSuccess, onError } = {}) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  // callback will call the shared processor
  const callback = (response) => processGoogleCredential(response, { onSuccess, onError })
  await ensureGoogleInitialized(clientId, callback)
  promptGoogle()
}
