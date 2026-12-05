import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BusFront, Clock3, MapPin, Route as RouteIcon } from 'lucide-react';
import api from '../services/api';

const DESTINATION_IMAGES = {
  'đà lạt': 'https://images.unsplash.com/photo-1640407388440-5f5ed318829f?auto=format&fit=crop&w=1200&q=82',
  'da lat': 'https://images.unsplash.com/photo-1640407388440-5f5ed318829f?auto=format&fit=crop&w=1200&q=82',
  'tp.hcm': 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=82',
  'tp hcm': 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=82',
  'hồ chí minh': 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=82',
  'ho chi minh': 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=82',
  'cần thơ': 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=82',
  'can tho': 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=82',
  'đà nẵng': 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&q=82',
  'da nang': 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&q=82',
  'phan rang': 'https://cdn.tgdd.vn/Files/2021/07/03/1365363/kinh-nghiem-du-lich-vinh-vinh-hy-ninh-thuan-202107031419407628.jpg',
  'vũng tàu': 'https://cdn.dealtoday.vn/e0a50daa4e0d4316a765ed3d34f8c5f1.jpg',
  'vung tau': 'https://cdn.dealtoday.vn/e0a50daa4e0d4316a765ed3d34f8c5f1.jpg',
  'buôn ma thuột': 'https://media.vietravel.com/images/Content/mua-xuan-o-buon-ma-thuot-1266.jpg',
  'buon ma thuot': 'https://media.vietravel.com/images/Content/mua-xuan-o-buon-ma-thuot-1266.jpg',
  'bình thuận': 'https://images.unsplash.com/photo-1589295780517-dc44e5f0e2a7?auto=format&fit=crop&w=1200&q=82',
  'binh thuan': 'https://images.unsplash.com/photo-1589295780517-dc44e5f0e2a7?auto=format&fit=crop&w=1200&q=82',
  'nha trang': 'https://images.unsplash.com/photo-1691810469041-7f05a6253597?auto=format&fit=crop&w=1200&q=82',
  'phan thiết': 'https://images.unsplash.com/photo-1591252215923-9fa0072a556d?auto=format&fit=crop&w=1200&q=82',
  'phan thiet': 'https://images.unsplash.com/photo-1591252215923-9fa0072a556d?auto=format&fit=crop&w=1200&q=82',
};

const FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=82',
  'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1200&q=82',
  'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&q=82',
];
const normalize = (value) => String(value || '').trim().toLowerCase();
const ROUTE_IMAGES = {
  'nha trang|tp.hcm': 'https://images.unsplash.com/photo-1700500790259-a2527558c3f2?auto=format&fit=crop&w=1200&q=82',
  'nha trang|tp hcm': 'https://images.unsplash.com/photo-1700500790259-a2527558c3f2?auto=format&fit=crop&w=1200&q=82',
};
const getRouteImage = (route, index = 0) => (
  ROUTE_IMAGES[`${normalize(route?.startPoint)}|${normalize(route?.endPoint)}`]
  || DESTINATION_IMAGES[normalize(route?.endPoint)]
  || FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]
);
const formatPrice = (value) => value ? `${Number(value).toLocaleString('vi-VN')}đ` : 'Liên hệ';

const Routes = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [routes, setRoutes] = useState([]);
  const [searchData, setSearchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (location.state?.searchResults) {
      setRoutes(location.state.searchResults);
      setSearchData(location.state.searchData);
      setLoading(false);
      return;
    }

    setLoadError('');
    api.get('/routes')
      .then(({ data }) => setRoutes(Array.isArray(data) ? data : []))
      .catch(() => {
        setRoutes([]);
        setLoadError('Không thể tải danh sách tuyến đường. Vui lòng kiểm tra kết nối và thử lại.');
      })
      .finally(() => setLoading(false));
  }, [location.state]);

  const title = searchData
    ? `Tuyến ${searchData.from} → ${searchData.to}`
    : 'Khám phá các tuyến đường';

  return (
    <main className="min-h-screen bg-slate-50 pb-20">
      <section className="border-b border-slate-200 bg-white">
        <div className="page-shell py-10 text-center sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary-700">
            <RouteIcon size={15} /> Điểm đến nổi bật
          </span>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Chọn điểm đến yêu thích và tìm chuyến xe phù hợp cho hành trình tiếp theo của bạn.
          </p>
        </div>
      </section>

      <section className="page-shell pt-8 sm:pt-10">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Đang tải tuyến đường">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-[390px] animate-pulse rounded-3xl bg-slate-200" />)}
          </div>
        ) : loadError ? (
          <div className="surface-card px-6 py-16 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-rose-500"><MapPin size={30} /></span>
            <h2 className="mt-5 text-xl font-black text-slate-900">Không thể tải tuyến đường</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{loadError}</p>
            <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-5">Thử lại</button>
          </div>
        ) : routes.length === 0 ? (
          <div className="surface-card px-6 py-16 text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary-50 text-primary-600"><MapPin size={30} /></span>
            <h2 className="mt-5 text-xl font-black text-slate-900">Không tìm thấy tuyến đường phù hợp</h2>
            <p className="mt-2 text-sm text-slate-500">Hãy thử lại với điểm đi hoặc điểm đến khác.</p>
          </div>
        ) : (
          <div className="route-card-grid grid items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {routes.map((route, index) => (
              <button
                key={route.routeId || index}
                type="button"
                onClick={() => navigate('/schedules', { state: { route } })}
                className="route-card group overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-soft transition duration-300 hover:-translate-y-1.5 hover:border-primary-200 hover:shadow-lift focus-visible:outline-primary-500"
              >
                <div className="route-card-image relative overflow-hidden bg-slate-200">
                  <img
                    src={getRouteImage(route, index)}
                    alt={`Phong cảnh ${route.endPoint}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" />
                  <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-sm font-black text-primary-700 shadow-lg backdrop-blur">
                    Từ {formatPrice(route.basePrice)}
                    {route.originalPrice > route.basePrice && (
                      <span className="ml-2 text-xs font-semibold text-slate-400 line-through">{formatPrice(route.originalPrice)}</span>
                    )}
                  </span>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-white/80"><MapPin size={14} /> Điểm đến</p>
                    <h2 className="mt-1 text-2xl font-black tracking-tight">{route.endPoint}</h2>
                  </div>
                </div>

                <div className="route-card-content p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600"><BusFront size={21} /></span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-400">Khởi hành từ</p>
                      <p className="truncate font-extrabold text-slate-900">{route.startPoint}</p>
                    </div>
                    <ArrowRight size={17} className="ml-auto shrink-0 text-primary-400 transition group-hover:translate-x-1" />
                  </div>
                  <div className="route-card-footer mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"><Clock3 size={15} className="text-primary-500" /> Nhiều chuyến mỗi ngày</span>
                    <span className="text-xs font-black text-primary-700">Xem chuyến</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Routes;
