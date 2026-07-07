import { useState, useEffect } from 'react';
import { api } from '../../lib/api';

export default function ClientAnalytics() {
  const [usage, setUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.setClientApiKey(localStorage.getItem('client_api_key') || '');
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const { data } = await api.getClientUsage();
      setUsage(data);
    } catch {
      console.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12 text-gray-500">Loading analytics...</div>;

  const totalRequests = usage?.daily_history?.reduce((sum: number, d: any) => sum + d.requests, 0) || 0;
  const avgDaily = usage?.daily_history?.length
    ? Math.round(totalRequests / usage.daily_history.length)
    : 0;
  const peakDay = usage?.daily_history
    ? Math.max(...usage.daily_history.map((d: any) => d.requests), 0)
    : 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card">
          <p className="text-sm text-gray-500">Total (7 days)</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{totalRequests.toLocaleString()}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Daily Average</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{avgDaily}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Peak Day</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{peakDay}</p>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Daily Request History</h2>
        {usage?.daily_history && usage.daily_history.length > 0 ? (
          <div className="space-y-2">
            {usage.daily_history.map((day: any) => (
              <div key={day.date} className="flex items-center gap-4">
                <span className="text-sm text-gray-500 w-24">{day.date}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-6 relative overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-nawwa-400 to-nawwa-600 h-6 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (day.requests / Math.max(1, usage.usage?.limit || 100)) * 100)}%` }}
                  />
                </div>
                <span className="text-sm font-semibold w-16 text-right">{day.requests}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No analytics data available yet.</p>
            <p className="text-sm mt-1">Data appears after you start making API calls.</p>
          </div>
        )}
      </div>

      <div className="card mt-6">
        <h2 className="text-lg font-semibold mb-3">Insights</h2>
        <ul className="text-sm text-gray-600 space-y-2">
          <li>• {usage?.usage?.remaining || 0} requests remaining today (out of {usage?.usage?.limit || 0})</li>
          <li>• {usage?.rag_enabled ? 'RAG is enabled - documents are used for context' : 'RAG is disabled - enable it in Settings to use document context'}</li>
          <li>• Plan: <span className="font-medium capitalize">{usage?.plan || 'free'}</span></li>
          <li>• Daily usage resets at midnight UTC</li>
        </ul>
      </div>
    </div>
  );
}
