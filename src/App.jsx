import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Header from './components/Header'
import Footer from './components/Footer'

const Home = lazy(() => import('./pages/Home'))
const SearchResults = lazy(() => import('./pages/SearchResults'))
const Booking = lazy(() => import('./pages/Booking'))
const Payment = lazy(() => import('./pages/Payment'))
const PaymentResult = lazy(() => import('./pages/PaymentResult'))
const BookingConfirm = lazy(() => import('./pages/BookingConfirm'))
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const AdminBuses = lazy(() => import('./pages/admin/AdminBuses'))
const AdminPromotions = lazy(() => import('./pages/admin/AdminPromotions'))
const AdminRoutes = lazy(() => import('./pages/admin/AdminRoutes'))
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings'))
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments'))
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications'))
const AdminReports = lazy(() => import('./pages/admin/AdminReports'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const SignInPage = lazy(() => import('./pages/SignInPage'))
const SignUpPage = lazy(() => import('./pages/SignUpPage'))
const RoutesPage = lazy(() => import('./pages/Routes'))
const Schedules = lazy(() => import('./pages/Schedules'))
const MyBookings = lazy(() => import('./pages/MyBookings'))
const UserInfo = lazy(() => import('./pages/UserInfo'))

function RouteLoader() {
  return (
    <div className="page-shell py-12" aria-label="Đang tải nội dung">
      <div className="animate-pulse space-y-5">
        <div className="h-8 w-56 rounded-lg bg-slate-200" />
        <div className="h-40 rounded-2xl bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-28 rounded-2xl bg-slate-200" />
          <div className="h-28 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </div>
  )
}

function AppRoutes() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {!isAdmin && <Header />}
      <main className="flex-grow">
        <Suspense fallback={<RouteLoader />}>
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<SignInPage />} />
          <Route path="/register" element={<SignUpPage />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/booking-confirm" element={<BookingConfirm />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/payment-result" element={<PaymentResult />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/profile" element={<UserInfo />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          {/* support variant URL '/payment/result' returned by some payment gateways */}
          <Route path="/payment/result" element={<PaymentResult />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/schedules" element={<Schedules />} />

          {/* Admin routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="users" element={<AdminUsers />} />
            <Route path="buses" element={<AdminBuses />} />
            <Route path="promotions" element={<AdminPromotions />} />
            <Route path="routes" element={<AdminRoutes />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="notifications" element={<AdminNotifications />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>
          </Routes>
        </Suspense>
      </main>
      {!isAdmin && <Footer />}
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  )
}
