import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

export default function AdminUsage() {
  const [usage, setUsage] = useState<any>(null);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadUsage(); }, [days]);

  const loadUsage = async () => {
    setLoading(true);
    try {
      const { data } = await api.getAdminUsage({ days });
      setUsage(data);
    } catch {
      console.error('Failed to load usage');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12">Loading usage data...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Usage Analytics</h1>
        <select className="select-field w-32" value={days} onChange={e => setDays(Number(e.target.value))}>
          <option value={7}>7 days</option>
          <option value={14}>14 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <p className="text-sm text-gray-500">Total Requests</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{(usage?.total_requests || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">Last {days} days</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Tokens Used</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{(usage?.total_tokens || 0).toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">All providers combined</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Avg Response Time</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{usage?.avg_response_time || 0}ms</p>
          <p className="text-xs text-gray-400 mt-1">Across all providers</p>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold mb-3">Usage Notes</h2>
        <ul className="text-sm text-gray-600 space-y-2">
          <li>• Usage data is tracked per-day per-tenant in Firestore.</li>
          <li>• Daily limits reset at midnight UTC.</li>
          <li>• Free tier: 100 requests/day | Pro: 1,000 | Enterprise: 10,000.</li>
          <li>• Cache hit rate typically reduces API calls by 40-60%.</li>
          <li>• For detailed per-tenant analytics, visit the Tenant detail page.</li>
        </ul>
      </div>
    </div>
  );
}
