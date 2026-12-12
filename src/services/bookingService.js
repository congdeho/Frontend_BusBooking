import api from './api';

/**
 * Booking Service - Handle all booking-related API calls
 */

// Create a new booking (PENDING) - backend should respond with bookingId
export const createBooking = async (bookingPayload) => {
  try {
    const response = await api.post('/bookings', bookingPayload);
    return response.data; // expect { bookingId: 123, ... }
  } catch (error) {
    console.error('Error creating booking:', error);
    throw error;
  }
};

// Add seats to an existing booking
export const addSeatsToBooking = async (bookingId, seatIds = []) => {
  try {
    const response = await api.post(`/bookings/${bookingId}/seats`, { seatIds });
    return response.data;
  } catch (error) {
    console.error('Error adding seats to booking:', error);
    throw error;
  }
};

// Get booking by ID
export const getBookingById = async (bookingId) => {
  try {
    const response = await api.get(`/bookings/${bookingId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching booking:', error);
    throw error;
  }
};

// Get booking details (includes seats, tickets, payment, invoice, meta)
export const getBookingDetails = async (bookingId) => {
  try {
    const response = await api.get(`/bookings/${bookingId}/details`);
    return response.data;
  } catch (error) {
    console.error('Error fetching booking details:', error);
    throw error;
  }
};

// Get user bookings
export const getUserBookings = async (userId) => {
  try {
    const response = await api.get(`/bookings/user/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    throw error;
  }
};

// Cancel a booking
export const cancelBooking = async (bookingId) => {
  try {
    const response = await api.delete(`/bookings/${bookingId}`);
    return response.data;
  } catch (error) {
    console.error('Error cancelling booking:', error);
    throw error;
  }
};

export const requestBookingCancellation = async (bookingId, reason) => {
  const response = await api.post(`/bookings/${bookingId}/cancellation-request`, { reason });
  return response.data;
};

export default {
  createBooking,
  addSeatsToBooking,
  getBookingById,
  getBookingDetails,
  getUserBookings,
  cancelBooking,
  requestBookingCancellation,
};
