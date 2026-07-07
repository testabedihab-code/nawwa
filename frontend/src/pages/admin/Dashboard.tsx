import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

interface Stats {
  tenants: { total: number; active: number };
  plans: { free: number; pro: number; enterprise: number };
  cache: { keys: number; memory: string };
  uptime: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [usage, setUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, usageRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsage({ days: 30 }),
      ]);
      setStats(statsRes.data);
      setUsage(usageRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    return `${d}d ${h}h`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Tenants</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.tenants.total || 0}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 text-xl">👥</div>
          </div>
          <p className="text-sm text-green-600 mt-2">{stats?.tenants.active || 0} active</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Free Plan</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats?.plans.free || 0}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center text-green-600 text-xl">🆓</div>
          </div>
          <p className="text-sm text-gray-500 mt-2">{stats?.plans.pro || 0} Pro · {stats?.plans.enterprise || 0} Enterprise</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Requests</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{(usage?.total_requests || 0).toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600 text-xl">📊</div>
          </div>
          <p className="text-sm text-gray-500 mt-2">Last 30 days</p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Uptime</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{formatUptime(stats?.uptime || 0)}</p>
            </div>
            <div className="w-12 h-12 bg-nawwa-100 rounded-lg flex items-center justify-center text-nawwa-600 text-xl">⚡</div>
          </div>
          <p className="text-sm text-gray-500 mt-2">Cache: {stats?.cache.keys || 0} keys</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Plan Distribution</h2>
          <div className="space-y-3">
            {[
              { label: 'Free', value: stats?.plans.free || 0, color: 'bg-green-500', total: stats?.tenants.total || 1 },
              { label: 'Pro', value: stats?.plans.pro || 0, color: 'bg-blue-500', total: stats?.tenants.total || 1 },
              { label: 'Enterprise', value: stats?.plans.enterprise || 0, color: 'bg-purple-500', total: stats?.tenants.total || 1 },
            ].map(item => (
              <div key={item.label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">{item.label}</span>
                  <span className="font-medium">{item.value}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className={`${item.color} h-2 rounded-full`} style={{ width: `${(item.value / item.total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">System Health</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-600">API Server</span>
              <span className="text-green-600 font-medium flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full inline-block" /> Online</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-600">Database</span>
              <span className="text-green-600 font-medium flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full inline-block" /> Connected</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <span className="text-gray-600">Cache (Redis)</span>
              <span className="text-green-600 font-medium flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full inline-block" /> {stats?.cache.keys || 0} keys</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-gray-600">AI Providers</span>
              <span className="text-green-600 font-medium">6 configured</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
