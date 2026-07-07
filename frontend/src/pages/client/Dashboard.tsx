import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

export default function ClientDashboard() {
  const [usage, setUsage] = useState<any>(null);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.setClientApiKey(localStorage.getItem('client_api_key') || '');
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [usageRes, configRes] = await Promise.all([
        api.getClientUsage(),
        api.getClientConfig(),
      ]);
      setUsage(usageRes.data);
      setConfig(configRes.data);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12 text-gray-500">Loading dashboard...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <p className="text-sm text-gray-500">Today's Requests</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{usage?.usage?.today || 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Daily Limit</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{usage?.usage?.limit || 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Remaining</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{usage?.usage?.remaining || 0}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Plan</p>
          <p className="text-3xl font-bold text-gray-900 mt-1 capitalize">{usage?.plan || 'free'}</p>
        </div>
      </div>

      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4">Daily Usage (Last 7 Days)</h2>
        {usage?.daily_history && usage.daily_history.length > 0 ? (
          <div className="space-y-2">
            {usage.daily_history.map((day: any) => (
              <div key={day.date} className="flex items-center gap-4">
                <span className="text-sm text-gray-500 w-24">{day.date}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-4">
                  <div
                    className="bg-nawwa-500 h-4 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (day.requests / Math.max(1, usage.usage.limit)) * 100)}%` }}
                  />
                </div>
                <span className="text-sm font-medium w-16 text-right">{day.requests}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">No usage data yet. Start making API calls!</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-3">System Prompt</h2>
          <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            {config?.system_prompt || 'No custom prompt set.'}
          </p>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold mb-3">RAG Status</h2>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
              config?.rag_enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
            }`}>
              {config?.rag_enabled ? 'Enabled' : 'Disabled'}
            </span>
            <p className="text-sm text-gray-500">
              {config?.rag_enabled
                ? 'Documents will be used as context for AI queries'
                : 'Enable RAG in Settings to use document context'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
