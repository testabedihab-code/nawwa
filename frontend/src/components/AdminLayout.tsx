import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';

const navigation = [
  { name: 'Dashboard', path: '/admin', icon: '📊' },
  { name: 'Tenants', path: '/admin/tenants', icon: '👥' },
  { name: 'Usage', path: '/admin/usage', icon: '📈' },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem('admin_user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <div className={`fixed inset-0 z-40 bg-gray-600 bg-opacity-75 transition-opacity lg:hidden ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setSidebarOpen(false)}
      />

      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-nawwa-900 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 px-6 py-5 border-b border-nawwa-800">
          <div className="w-8 h-8 bg-nawwa-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">NC</div>
          <div>
            <h1 className="text-white font-semibold text-lg">Nawwa Code</h1>
            <p className="text-nawwa-300 text-xs">Admin Panel</p>
          </div>
        </div>

        <nav className="mt-6 px-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive ? 'bg-nawwa-700 text-white' : 'text-gray-400 hover:text-white hover:bg-nawwa-700/50'
                }`}
              >
                <span>{item.icon}</span>
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-nawwa-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 bg-nawwa-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
              {user.name?.[0] || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{user.name || 'Admin'}</p>
              <p className="text-nawwa-300 text-xs truncate">{user.email}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full text-left text-gray-400 hover:text-white text-sm py-2 px-3 rounded-lg hover:bg-nawwa-700/50 transition-colors">
            Sign Out
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-gray-200 px-6 py-4 lg:hidden">
          <button onClick={() => setSidebarOpen(true)} className="text-gray-600 hover:text-gray-900">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
