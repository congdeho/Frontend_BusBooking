import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaBus } from 'react-icons/fa';

const Routes = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [routes, setRoutes] = useState([]);
  const [searchData, setSearchData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (location.state && location.state.searchResults) {
      setRoutes(location.state.searchResults);
      setSearchData(location.state.searchData);
      setLoading(false);
    } else {
      // Lấy toàn bộ tuyến đường từ API
      fetch('http://localhost:8080/api/routes', {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      })
        .then(res => res.json())
        .then(data => {
          setRoutes(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [location.state]);

  return (
    <div className="container mx-auto px-4 py-16">
      <h2 className="text-3xl font-bold text-center mb-10 text-gray-800">
        {searchData ? `Kết quả tìm kiếm: ${searchData.from} → ${searchData.to}` : 'Tất cả tuyến đường'}
      </h2>
      {loading ? (
        <div className="text-center text-gray-500">Đang tải...</div>
      ) : routes.length === 0 ? (
        <p className="text-center text-gray-500">Không tìm thấy tuyến đường phù hợp.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {routes.map((route) => (
            <div
              key={route.routeId}
              className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-xl transition"
              onClick={() => navigate('/schedules', { state: { route } })}
            >
              <div className="flex items-center justify-between mb-4">
                <FaBus className="text-primary-600 text-2xl" />
                <span className="text-primary-600 font-bold text-lg">
                  {route.basePrice ? route.basePrice.toLocaleString('vi-VN') + 'đ' : ''}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                {route.startPoint} - {route.endPoint}
              </h3>
              <p className="text-gray-600 text-sm">Nhiều chuyến trong ngày</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Routes;
