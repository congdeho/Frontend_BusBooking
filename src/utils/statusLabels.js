export const bookingStatusLabels = {
  PENDING: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Đã hoàn tất',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Đã hết hạn',
};

export const fleetStatusLabels = {
  ACTIVE: 'Đang hoạt động',
  MAINTENANCE: 'Đang bảo trì',
  INACTIVE: 'Ngừng hoạt động',
  RETIRED: 'Ngừng khai thác',
};

export const paymentStatusLabels = {
  PENDING: 'Chờ thanh toán',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
};

export const promotionStatusLabels = {
  DRAFT: 'Bản nháp',
  ACTIVE: 'Đang áp dụng',
  INACTIVE: 'Tạm dừng',
  EXPIRED: 'Đã hết hạn',
  ARCHIVED: 'Đã lưu trữ',
};

export function statusLabel(labels, value) {
  return labels[String(value ?? '').trim().toUpperCase()] ?? 'Chưa xác định';
}
