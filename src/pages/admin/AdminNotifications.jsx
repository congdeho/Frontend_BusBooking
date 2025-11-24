import React from 'react';

export default function AdminNotifications() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Thông báo cho khách</h1>
      <p className="text-gray-600 mb-6">Tính năng này đang được phát triển. Backend chưa hỗ trợ endpoint thông báo.</p>
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded">
        Vui lòng quay lại sau.
      </div>
    </div>
  );
}
