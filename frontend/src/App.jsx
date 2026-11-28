// All pages of the application and their addresses (React Router).

import { Navigate, Route, Routes } from 'react-router-dom';
import CustomerLayout from './layouts/CustomerLayout.jsx';
import StaffLayout from './layouts/StaffLayout.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';

import HomePage from './pages/HomePage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import OrderConfirmationPage from './pages/OrderConfirmationPage.jsx';
import TrackOrderPage from './pages/TrackOrderPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

import StaffLoginPage from './pages/staff/StaffLoginPage.jsx';
import DashboardPage from './pages/staff/DashboardPage.jsx';
import OrdersPage from './pages/staff/OrdersPage.jsx';
import MenuManagementPage from './pages/staff/MenuManagementPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Customer website */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
        <Route path="/track" element={<TrackOrderPage />} />
        <Route path="/track/:orderNumber" element={<TrackOrderPage />} />
      </Route>

      {/* Staff area */}
      <Route path="/staff/login" element={<StaffLoginPage />} />
      <Route path="/staff" element={<ProtectedRoute><StaffLayout /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="menu" element={<MenuManagementPage />} />
        <Route path="dashboard" element={<Navigate to="/staff" replace />} />
      </Route>

      <Route element={<CustomerLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
