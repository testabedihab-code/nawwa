import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'admin' | 'client'>('admin');
  const [clientKey, setClientKey] = useState('');

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.adminLogin(email, password);
      toast.success('Welcome back!');
      navigate('/admin');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleClientLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.validateApiKey(clientKey);
      localStorage.setItem('client_api_key', clientKey);
      localStorage.setItem('client_tenant_id', data.tenant_id);
      localStorage.setItem('client_tenant_name', data.tenant_name);
      api.setClientApiKey(clientKey);
      toast.success('Connected to Nawwa Code!');
      navigate('/client');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Invalid API key');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-nawwa-900 via-nawwa-800 to-nawwa-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <span className="text-nawwa-600 font-bold text-2xl">NC</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Nawwa Code</h1>
          <p className="text-nawwa-200 mt-2">Unified AI Platform</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setMode('admin')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === 'admin' ? 'bg-white shadow text-nawwa-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Admin Login
            </button>
            <button
              onClick={() => setMode('client')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${mode === 'client' ? 'bg-white shadow text-nawwa-700' : 'text-gray-500 hover:text-gray-700'}`}
            >
              Client Access
            </button>
          </div>

          {mode === 'admin' ? (
            <form onSubmit={handleAdminLogin}>
              <div className="mb-4">
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" className="input-field" placeholder="admin@company.com"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div className="mb-6">
                <label className="label" htmlFor="password">Password</label>
                <input id="password" type="password" className="input-field" placeholder="Enter password"
                  value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
              <p className="text-center mt-4 text-sm text-gray-500">
                First time? <Link to="/setup" className="text-nawwa-600 hover:text-nawwa-700 font-medium">Create Admin</Link>
              </p>
            </form>
          ) : (
            <form onSubmit={handleClientLogin}>
              <div className="mb-6">
                <label className="label" htmlFor="apiKey">Your API Key</label>
                <input id="apiKey" type="text" className="input-field font-mono text-sm" placeholder="nw-company-xxxxxxxx..."
                  value={clientKey} onChange={e => setClientKey(e.target.value)} required />
                <p className="text-xs text-gray-500 mt-1">Enter the API key provided by your admin</p>
              </div>
              <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                {loading ? 'Connecting...' : 'Connect to Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
