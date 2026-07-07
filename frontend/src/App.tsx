import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import LoginPage from './pages/admin/LoginPage';
import SetupPage from './pages/admin/SetupPage';
import AdminDashboard from './pages/admin/Dashboard';
import AdminTenants from './pages/admin/Tenants';
import AdminTenantDetail from './pages/admin/TenantDetail';
import AdminUsage from './pages/admin/Usage';
import ClientDashboard from './pages/client/Dashboard';
import ClientDocuments from './pages/client/Documents';
import ClientSettings from './pages/client/Settings';
import ClientApiKeys from './pages/client/ApiKeys';
import ClientAnalytics from './pages/client/Analytics';
import AdminLayout from './components/AdminLayout';
import ClientLayout from './components/ClientLayout';

function ProtectedAdminRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('admin_token');
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function ProtectedClientRoute({ children }: { children: React.ReactNode }) {
  const apiKey = localStorage.getItem('client_api_key');
  if (!apiKey) return <Navigate to="/client/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup" element={<SetupPage />} />

      <Route path="/admin" element={<ProtectedAdminRoute><AdminLayout /></ProtectedAdminRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="tenants" element={<AdminTenants />} />
        <Route path="tenants/:id" element={<AdminTenantDetail />} />
        <Route path="usage" element={<AdminUsage />} />
      </Route>

      <Route path="/client" element={<ProtectedClientRoute><ClientLayout /></ProtectedClientRoute>}>
        <Route index element={<ClientDashboard />} />
        <Route path="documents" element={<ClientDocuments />} />
        <Route path="settings" element={<ClientSettings />} />
        <Route path="api-keys" element={<ClientApiKeys />} />
        <Route path="analytics" element={<ClientAnalytics />} />
      </Route>

      <Route path="/" element={<Navigate to="/admin" replace />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
