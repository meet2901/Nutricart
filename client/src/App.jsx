import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import LoginPage from './pages/LoginPage.jsx';
import StorefrontPage from './pages/StorefrontPage.jsx';
import AiPlannerPage from './pages/AiPlannerPage.jsx';
import PantryPage from './pages/PantryPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar />
        <CartDrawer />
        <Routes>
          <Route path="/" element={<StorefrontPage />} />
          <Route path="/ai-planner" element={<AiPlannerPage />} />
          <Route path="/pantry" element={<PantryPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
