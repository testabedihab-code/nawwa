import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';

const navigation = [
  { name: 'Dashboard', path: '/client', icon: '📊' },
  { name: 'Documents', path: '/client/documents', icon: '📄' },
  { name: 'API Keys', path: '/client/api-keys', icon: '🔑' },
  { name: 'Settings', path: '/client/settings', icon: '⚙️' },
  { name: 'Analytics', path: '/client/analytics', icon: '📈' },
];

export default function ClientLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const tenantName = localStorage.getItem('client_tenant_name') || 'My Company';

  const handleLogout = () => {
    localStorage.removeItem('client_api_key');
    localStorage.removeItem('client_tenant_id');
    localStorage.removeItem('client_tenant_name');
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <div className={`fixed inset-0 z-40 bg-gray-600 bg-opacity-75 transition-opacity lg:hidden ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setSidebarOpen(false)}
      />

      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-200">
          <div className="w-8 h-8 bg-nawwa-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">NC</div>
          <div>
            <h1 className="font-semibold text-lg text-gray-900">Nawwa Code</h1>
            <p className="text-gray-500 text-xs">Client Dashboard</p>
          </div>
        </div>

        <div className="px-4 py-3 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-900">{tenantName}</p>
        </div>

        <nav className="mt-2 px-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive ? 'bg-nawwa-50 text-nawwa-700' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <span>{item.icon}</span>
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <button onClick={handleLogout} className="w-full text-left text-gray-500 hover:text-red-600 text-sm py-2 px-3 rounded-lg hover:bg-red-50 transition-colors">
            Disconnect
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-gray-200 px-6 py-4 lg:hidden flex items-center justify-between">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-600 hover:text-gray-900">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="font-medium text-gray-900">{tenantName}</span>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
