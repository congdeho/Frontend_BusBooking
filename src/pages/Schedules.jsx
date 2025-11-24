import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaMapMarkerAlt, FaCalendarAlt, FaSearch } from 'react-icons/fa';

const Schedules = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const route = location.state?.route;
  // Lấy điểm đón/trả mặc định từ route nếu có
  const [searchData, setSearchData] = useState({
    from: route?.startPoint || '',
    to: route?.endPoint || '',
    date: ''
  });
  // Bộ lọc loại xe
  const [busTypeFilter, setBusTypeFilter] = useState('');
  // Bộ lọc sắp xếp
  const [sortOption, setSortOption] = useState('default');
  // Lưu lại tất cả schedules để lọc phía client nếu cần
  const [allSchedules, setAllSchedules] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!route?.routeId) return;
    setLoading(true);
    let url = `http://localhost:8080/api/schedules?routeId=${route.routeId}`;
    if (searchData.date) {
      url += `&date=${searchData.date}`;
    }
    fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    })
      .then(res => res.json())
      .then(data => {
        setAllSchedules(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [route, searchData.date]);

  // Lọc và sắp xếp
  useEffect(() => {
    let filtered = allSchedules;
    console.log('allSchedules:', allSchedules);
    console.log('searchData.from:', searchData.from, 'searchData.to:', searchData.to);

    // Nếu không có departureStation/arrivalStation, fallback sang startPoint/endPoint
    if (searchData.from.trim() !== '') {
      filtered = filtered.filter(sch => {
        const dep = sch.departureStation || sch.startPoint;
        const match = dep?.toLowerCase().includes(searchData.from.trim().toLowerCase());
        console.log('Check departure:', dep, 'match:', match);
        return match;
      });
    }
    if (searchData.to.trim() !== '') {
      filtered = filtered.filter(sch => {
        const arr = sch.arrivalStation || sch.endPoint;
        const match = arr?.toLowerCase().includes(searchData.to.trim().toLowerCase());
        console.log('Check arrival:', arr, 'match:', match);
        return match;
      });
    }
    if (busTypeFilter) {
      filtered = filtered.filter(sch =>
        sch.busType?.toLowerCase().includes(busTypeFilter.toLowerCase())
      );
    }
    // Sắp xếp
    if (sortOption === 'earliest') {
      filtered = [...filtered].sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));
    } else if (sortOption === 'latest') {
      filtered = [...filtered].sort((a, b) => new Date(b.departureTime) - new Date(a.departureTime));
    } else if (sortOption === 'priceAsc') {
      filtered = [...filtered].sort((a, b) => (a.price || 0) - (b.price || 0));
    } else if (sortOption === 'priceDesc') {
      filtered = [...filtered].sort((a, b) => (b.price || 0) - (a.price || 0));
    }
    console.log('Filtered schedules:', filtered);
    setSchedules(filtered);
  }, [allSchedules, searchData.from, searchData.to, busTypeFilter, sortOption]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSearchData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // Khi submit, fetch lại dữ liệu với các tham số tìm kiếm mới
    if (!route?.routeId) return;
    setLoading(true);
    let url = `http://localhost:8080/api/schedules?routeId=${route.routeId}`;
    if (searchData.date) {
      url += `&date=${searchData.date}`;
    }
    fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    })
      .then(res => res.json())
      .then(data => {
        // Lọc theo điểm đón và điểm trả ngay sau khi fetch
        let filtered = data;
        if (searchData.from.trim() !== '') {
          filtered = filtered.filter(sch =>
            sch.departureStation?.toLowerCase().includes(searchData.from.trim().toLowerCase())
          );
        }
        if (searchData.to.trim() !== '') {
          filtered = filtered.filter(sch =>
            sch.arrivalStation?.toLowerCase().includes(searchData.to.trim().toLowerCase())
          );
        }
        setAllSchedules(data); // lưu tất cả để bộ lọc sidebar hoạt động
        setSchedules(filtered); // hiển thị kết quả tìm kiếm
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  // Lấy danh sách loại xe duy nhất cho bộ lọc
  const busTypes = Array.from(new Set(allSchedules.map(sch => sch.busType).filter(Boolean)));

  if (!route) {
    return <div className="text-center py-16">Không tìm thấy thông tin tuyến đường.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Thanh tìm kiếm chuyến ở trên */}
      <div className="bg-white rounded-lg shadow p-4 mb-6 max-w-5xl mx-auto">
        <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          {/* Điểm đi */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Điểm đón</label>
            <div className="relative">
              <FaMapMarkerAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                name="from"
                value={searchData.from}
                onChange={handleInputChange}
                placeholder="Nhập điểm đón"
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-gray-700"
              />
            </div>
          </div>
          {/* Điểm đến */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Điểm trả</label>
            <div className="relative">
              <FaMapMarkerAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                name="to"
                value={searchData.to}
                onChange={handleInputChange}
                placeholder="Nhập điểm trả"
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-gray-700"
              />
            </div>
          </div>
          {/* Ngày đi */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ngày đi</label>
            <div className="relative">
              <FaCalendarAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="date"
                name="date"
                value={searchData.date}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-gray-700"
              />
            </div>
          </div>
          {/* Nút tìm kiếm */}
          <div>
            <button
              type="submit"
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center justify-center space-x-2 transition duration-200"
            >
              <FaSearch />
              <span>Tìm chuyến</span>
            </button>
          </div>
        </form>
      </div>
      {/* Layout 2 cột: Bộ lọc bên trái, danh sách chuyến bên phải */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar bộ lọc */}
        <aside className="w-full md:w-64 bg-white rounded-lg shadow p-4 mb-6 md:mb-0 flex-shrink-0">
          <div className="mb-6">
            <h3 className="font-bold text-gray-700 mb-2">Sắp xếp</h3>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'default'}
                  onChange={() => setSortOption('default')}
                />
                <span>Mặc định</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'earliest'}
                  onChange={() => setSortOption('earliest')}
                />
                <span>Giờ đi sớm nhất</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'latest'}
                  onChange={() => setSortOption('latest')}
                />
                <span>Giờ đi muộn nhất</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'priceAsc'}
                  onChange={() => setSortOption('priceAsc')}
                />
                <span>Giá tăng dần</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="sort"
                  checked={sortOption === 'priceDesc'}
                  onChange={() => setSortOption('priceDesc')}
                />
                <span>Giá giảm dần</span>
              </label>
            </div>
          </div>
          {/* Bộ lọc loại xe */}
          {busTypes.length > 0 && (
            <div className="mb-6">
              <h3 className="font-bold text-gray-700 mb-2">Loại xe</h3>
              <div className="flex flex-col gap-2">
                <button
                  className={`px-3 py-1 rounded-full text-sm border text-left ${busTypeFilter === '' ? 'bg-primary-600 text-white' : 'bg-white text-gray-700'}`}
                  onClick={() => setBusTypeFilter('')}
                  type="button"
                >
                  Tất cả
                </button>
                {busTypes.map(type => (
                  <button
                    key={type}
                    className={`px-3 py-1 rounded-full text-sm border text-left ${busTypeFilter === type ? 'bg-primary-600 text-white' : 'bg-white text-gray-700'}`}
                    onClick={() => setBusTypeFilter(type)}
                    type="button"
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* Có thể bổ sung thêm các bộ lọc khác ở đây */}
        </aside>
        {/* Danh sách chuyến xe */}
        <main className="flex-1">
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-2">
              {route.startPoint} → {route.endPoint}
            </h2>
            <p className="text-gray-600">Danh sách chuyến xe</p>
          </div>
          {loading ? (
            <div className="text-center text-gray-500">Đang tải chuyến xe...</div>
          ) : schedules.length === 0 ? (
            <div className="text-center text-gray-500">Không có chuyến xe nào cho tuyến này.</div>
          ) : (
            <div className="space-y-6">
              {schedules.map((sch) => (
                <div
                  key={sch.scheduleId}
                  className="relative bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between p-6 overflow-hidden"
                >
                  {/* Ưu đãi giờ chót */}
                  <div className="absolute top-0 left-0 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-br-xl rounded-tl-xl z-10">
                    ƯU ĐÃI GIỜ CHÓT
                  </div>
                  {/* Ảnh xe (nếu có) */}
                  <div className="flex-shrink-0 w-full md:w-40 flex items-center justify-center mb-4 md:mb-0">
                    <img
                      src={sch.busImage || '/bus-default.jpg'}
                      alt="bus"
                      className="w-32 h-20 object-cover rounded-lg border"
                      onError={e => { e.target.src = '/bus-default.jpg'; }}
                    />
                  </div>
                  {/* Thông tin chuyến */}
                  <div className="flex-1 md:ml-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-bold text-lg text-gray-800">{sch.busName || 'Nhà xe'}</span>
                          {sch.rating && (
                            <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded">
                              ★ {sch.rating}
                            </span>
                          )}
                        </div>
                        <div className="text-gray-500 text-sm mb-2">{sch.busType || ''} {sch.totalSeats ? `- ${sch.totalSeats} chỗ` : ''}</div>
                      </div>
                      {/* Giá vé */}
                      <div className="text-right md:text-left mt-2 md:mt-0">
                        <div className="text-xs text-gray-400 line-through">
                          {sch.originalPrice && sch.originalPrice > sch.price
                            ? sch.originalPrice.toLocaleString('vi-VN') + 'đ'
                            : ''}
                        </div>
                        <div className="text-xl font-bold text-red-500">
                          {sch.price
                            ? `Từ ${sch.price.toLocaleString('vi-VN')}đ`
                            : (route.basePrice ? `Từ ${route.basePrice.toLocaleString('vi-VN')}đ` : '')}
                        </div>
                      </div>
                    </div>
                    {/* Giờ đi - đến */}
                    <div className="flex items-center space-x-4 mt-2 mb-2">
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-lg text-gray-800">
                          {sch.departureTime ? new Date(sch.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                        </span>
                        <span className="text-xs text-gray-500">Đi</span>
                      </div>
                      <span className="text-gray-400">→</span>
                      <div className="flex flex-col items-center">
                        <span className="font-bold text-lg text-gray-800">
                          {sch.arrivalTime ? new Date(sch.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                        </span>
                        <span className="text-xs text-gray-500">Đến</span>
                      </div>
                      <span className="ml-4 text-xs text-gray-500">
                        {sch.departureTime && sch.arrivalTime
                          ? (() => {
                              const start = new Date(sch.departureTime);
                              const end = new Date(sch.arrivalTime);
                              const diff = Math.round((end - start) / (1000 * 60));
                              const h = Math.floor(diff / 60);
                              const m = diff % 60;
                              return `${h}h${m > 0 ? m + 'm' : ''}`;
                            })()
                          : ''}
                      </span>
                    </div>
                    {/* Điểm đón/trả */}
                    <div className="flex flex-wrap gap-2 text-xs text-gray-600 mb-2">
                      <span>
                        <span className="font-semibold">Điểm đón:</span> {sch.departureStation || '---'}
                      </span>
                      <span>
                        <span className="font-semibold">Điểm trả:</span> {sch.arrivalStation || '---'}
                      </span>
                    </div>
                    {/* Số ghế trống */}
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded">
                        {typeof sch.availableSeats === 'number'
                          ? `Còn ${sch.availableSeats} chỗ trống`
                          : ''}
                      </span>
                      {/* Ưu đãi/khuyến mãi nếu có */}
                      {sch.promotion && (
                        <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-2 py-0.5 rounded">
                          {sch.promotion}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Nút chọn chuyến */}
                  <div className="flex flex-col items-end mt-4 md:mt-0 md:ml-6">
                    
                    <button
                      className="bg-yellow-400 hover:bg-yellow-500 text-white font-semibold px-6 py-2 rounded-lg shadow transition"
                      onClick={() => navigate('/booking', { state: { schedule: sch } })}
                    >
                      Chọn chuyến
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Schedules;
