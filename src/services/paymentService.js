import api from './api';

/**
 * Payment Service - Handle all payment-related API calls
 */

// Create payment request (VNPay)
export const createPaymentVNPay = async (bookingId, amount, returnUrl) => {
  try {
    const response = await api.post('/payments/vnpay/create', {
      bookingId,
      amount,
      returnUrl,
      locale: 'vn'
    });
    return response.data;
  } catch (error) {
    console.error('Error creating VNPay payment:', error);
    throw error;
  }
};

// Verify payment result from VNPay
export const verifyVNPayPayment = async (paymentParams) => {
  try {
    const response = await api.post('/payments/vnpay/verify', paymentParams);
    return response.data;
  } catch (error) {
    console.error('Error verifying VNPay payment:', error);
    throw error;
  }
};

// Get payment details
export const getPaymentDetails = async (paymentId) => {
  try {
    const response = await api.get(`/payments/${paymentId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching payment details:', error);
    throw error;
  }
};

// Get payment history for a booking
export const getBookingPayments = async (bookingId) => {
  try {
    const response = await api.get(`/payments/booking/${bookingId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching booking payments:', error);
    throw error;
  }
};

// Refund payment
export const refundPayment = async (paymentId, reason) => {
  try {
    const response = await api.post(`/payments/${paymentId}/refund`, { reason });
    return response.data;
  } catch (error) {
    console.error('Error refunding payment:', error);
    throw error;
  }
};

export default {
  createPaymentVNPay,
  verifyVNPayPayment,
  getPaymentDetails,
  getBookingPayments,
  refundPayment
};

// --- New helpers for unified checkout flow ---

// Create checkout URL for a booking (backend endpoint: POST /payments/checkout)
export const createCheckout = async (bookingId) => {
  try {
    const response = await api.post('/payments/checkout', { bookingId });
    return response.data; // expect { paymentUrl: 'https://...' }
  } catch (error) {
    console.error('Error creating checkout:', error);
    throw error;
  }
};

// Confirm VNPay payment - forward VNPay query/form params to backend for verification
export const confirmVnPay = async (paramsObj) => {
  try {
    // paramsObj can be either:
    // - a raw urlencoded string (preferred) — e.g. window.location.search.slice(1)
    // - an object mapping of params (legacy). If it's an object we re-encode it.
    let bodyStr;
    if (typeof paramsObj === 'string') {
      bodyStr = paramsObj; // assume already urlencoded (preserve original VNPay encoding)
    } else {
      // build urlencoded body from object (fallback)
      const body = new URLSearchParams();
      Object.keys(paramsObj).forEach((k) => {
        if (paramsObj[k] !== undefined && paramsObj[k] !== null) {
          body.append(k, String(paramsObj[k]));
        }
      });
      bodyStr = body.toString();
    }

    // Debug: print exact string we will send so we can compare with VNPay's input
    try {
      console.debug('[confirmVnPay] sending urlencoded body:', bodyStr);
    } catch (e) {
      /* ignore console errors */
    }

    // Note: backend endpoint expected: POST /payments/vnpay/confirm
    // Send the raw urlencoded string WITHOUT the default axios `api` instance so we don't
    // attach Authorization headers (the VNPay return/notify endpoints are typically public
    // and may be rejected if an invalid/expired token is present). Use fetch which does
    // not include our auth header by default.
    const endpoint = (import.meta.env.VITE_API_BASE || '/api') + '/payments/vnpay/confirm';
    const fetchResp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: bodyStr,
      // do not send credentials by default; backend should accept public calls for VNPay
      // If your backend requires cookies/credentials, set credentials: 'include'
    });

    if (!fetchResp.ok) {
      const text = await fetchResp.text().catch(() => null);
      const e = new Error(`VNPay confirm failed: ${fetchResp.status} ${fetchResp.statusText}`);
      e.response = { status: fetchResp.status, data: text };
      throw e;
    }

    const data = await fetchResp.json().catch(() => null);
    return data;
  } catch (error) {
    console.error('Error confirming VNPay payment:', error);
    throw error;
  }
};

// Note: createCheckout and confirmVnPay are exported as named exports above.
