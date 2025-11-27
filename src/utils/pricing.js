// pricing helpers
// Centralize displayed price logic so all pages use the same priority rules.
export function getDisplayedPrice(schedule = {}, route = {}) {
  if (!schedule) return 0;
  if (typeof schedule.computedPrice === 'number') return schedule.computedPrice;
  if (schedule.priceBreakdown && typeof schedule.priceBreakdown.finalPrice === 'number') return schedule.priceBreakdown.finalPrice;
  if (typeof schedule.price === 'number') return schedule.price;
  if (typeof schedule.basePrice === 'number') return schedule.basePrice;
  if (route && typeof route.basePrice === 'number') return route.basePrice;
  return 0;
}

export function getOriginalPrice(schedule = {}) {
  if (!schedule) return null;
  if (schedule.originalPrice !== undefined && schedule.originalPrice !== null) return schedule.originalPrice;
  if (schedule.priceBreakdown && typeof schedule.priceBreakdown.afterType === 'number') return schedule.priceBreakdown.afterType;
  return null;
}

export function formatVnd(amount) {
  if (amount === null || amount === undefined) return '-';
  try {
    return Number(amount).toLocaleString('vi-VN') + ' đ';
  } catch (e) {
    return String(amount);
  }
}

export default {
  getDisplayedPrice,
  getOriginalPrice,
  formatVnd
};
