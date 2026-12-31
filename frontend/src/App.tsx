import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { AdminLogin } from './pages/AdminLogin';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { ProfilePage } from './pages/ProfilePage';
import { AccountSettingsPage, EditProfilePage } from './pages/AccountSettingsPage';
import { AllAutopoolPage, AutopoolTreeZoomPage } from './pages/PoolPages';
import { AddFundPage } from './pages/AddFundPage';
import { TopupPage } from './pages/TopupPage';
import { WithdrawalPage } from './pages/WithdrawalPage';
import { ConvertFundPage, TransferFundPage } from './pages/TransferConvertPages';
import { HistoryPage } from './pages/HistoryPages';
import { AutoPoolTreePage, GenealogyListPage, MatrixTreePage } from './pages/GenealogyPages';
import { UserGenealogy } from './pages/UserGenealogy';
import { IncomeDetailsPage } from './pages/IncomeDetailsPage';
import { IncomeReportPage } from './pages/IncomeReportPage';
import { SupportPage } from './pages/SupportPage';
import { AdminOverview, AdminSettings, AdminTickets, AdminUsers, AdminWithdrawals } from './pages/AdminPages';
import { AdminGenealogy } from './pages/AdminGenealogy';
import { DemoModals } from './components/DemoModals';

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-[#0b0618] flex items-center justify-center text-purple-200 text-sm">Loading...</div>;
  if (!user) return <Navigate to={adminOnly ? '/admin/login' : '/login'} replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard/user" replace />;
  return <>{children}</>;
};

const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard/user'} replace />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <DemoModals />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard/user" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/user/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/user/profile/edit" element={<ProtectedRoute><EditProfilePage /></ProtectedRoute>} />
          <Route path="/user/accountsettings/create" element={<ProtectedRoute><AccountSettingsPage /></ProtectedRoute>} />
          <Route path="/user/fund/add" element={<ProtectedRoute><AddFundPage /></ProtectedRoute>} />
          <Route path="/add-fund/history" element={<ProtectedRoute><HistoryPage mode="add-fund" /></ProtectedRoute>} />

          <Route path="/direct-users" element={<ProtectedRoute><GenealogyListPage mode="directs" /></ProtectedRoute>} />
          <Route path="/team-users" element={<ProtectedRoute><GenealogyListPage mode="generation" /></ProtectedRoute>} />
          <Route path="/genealogy-tree" element={<ProtectedRoute><UserGenealogy /></ProtectedRoute>} />
          <Route path="/user/pool" element={<ProtectedRoute><AllAutopoolPage /></ProtectedRoute>} />
          <Route path="/user/pool-tree" element={<ProtectedRoute><AutopoolTreeZoomPage /></ProtectedRoute>} />
          <Route path="/matrix-tree" element={<ProtectedRoute><MatrixTreePage /></ProtectedRoute>} />
          <Route path="/autopool-tree" element={<ProtectedRoute><AutoPoolTreePage /></ProtectedRoute>} />

          <Route path="/user/payout" element={<ProtectedRoute><WithdrawalPage /></ProtectedRoute>} />
          <Route path="/user/my-withdrawals" element={<ProtectedRoute><HistoryPage mode="withdrawals" /></ProtectedRoute>} />
          <Route path="/user/fund/transfer" element={<ProtectedRoute><TransferFundPage /></ProtectedRoute>} />
          <Route path="/user/walletinternal/transfer" element={<ProtectedRoute><ConvertFundPage /></ProtectedRoute>} />

          <Route path="/user/topup/index" element={<ProtectedRoute><TopupPage /></ProtectedRoute>} />
          <Route path="/user/order/history" element={<ProtectedRoute><HistoryPage mode="orders" /></ProtectedRoute>} />

          <Route path="/income/details/direct" element={<ProtectedRoute><IncomeDetailsPage type="direct" /></ProtectedRoute>} />
          <Route path="/income/details/level" element={<ProtectedRoute><IncomeDetailsPage type="level" /></ProtectedRoute>} />
          <Route path="/income/details/pool" element={<ProtectedRoute><IncomeDetailsPage type="rebirth" /></ProtectedRoute>} />
          <Route path="/income/details/rebirth" element={<ProtectedRoute><IncomeDetailsPage type="rebirth" /></ProtectedRoute>} />
          <Route path="/income/details/autopool" element={<ProtectedRoute><IncomeDetailsPage type="autopool" /></ProtectedRoute>} />
          <Route path="/user/income-report" element={<ProtectedRoute><IncomeReportPage /></ProtectedRoute>} />
          <Route path="/user/support" element={<ProtectedRoute><SupportPage /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminOverview /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/genealogy" element={<ProtectedRoute adminOnly><AdminGenealogy /></ProtectedRoute>} />
          <Route path="/admin/withdrawals" element={<ProtectedRoute adminOnly><AdminWithdrawals /></ProtectedRoute>} />
          <Route path="/admin/tickets" element={<ProtectedRoute adminOnly><AdminTickets /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute adminOnly><AdminSettings /></ProtectedRoute>} />

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
