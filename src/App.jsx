import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import SearchResults from './pages/SearchResults'
import Booking from './pages/Booking'
import Payment from './pages/Payment'
import PaymentResult from './pages/PaymentResult'
import BookingConfirm from './pages/BookingConfirm'
import AdminLayout from './pages/admin/AdminLayout'
import AdminUsers from './pages/admin/AdminUsers'
import AdminBuses from './pages/admin/AdminBuses'
import AdminPromotions from './pages/admin/AdminPromotions'
import AdminRoutes from './pages/admin/AdminRoutes'
import AdminBookings from './pages/admin/AdminBookings'
import AdminPayments from './pages/admin/AdminPayments'
import AdminNotifications from './pages/admin/AdminNotifications'
import AdminReports from './pages/admin/AdminReports'
import AdminLogin from './pages/admin/AdminLogin'
import SignInPage from './pages/SignInPage'
import SignUpPage from './pages/SignUpPage'
import RoutesPage from './pages/Routes'
import Schedules from './pages/Schedules'
import MyBookings from './pages/MyBookings'
import UserInfo from './pages/UserInfo'

function AppRoutes() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <div className="flex flex-col min-h-screen">
      {!isAdmin && <Header />}
      <main className="flex-grow">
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
