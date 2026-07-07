import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

export default function SetupPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [exists, setExists] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      navigate('/admin');
      return;
    }
    setChecking(false);
  }, [navigate]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.adminSetup(email, password, name);
      toast.success('Admin created! Please login.');
      navigate('/login');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  if (checking) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-nawwa-900 via-nawwa-800 to-nawwa-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Initial Setup</h1>
          <p className="text-nawwa-200 mt-2">Create your admin account</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSetup}>
            <div className="mb-4">
              <label className="label">Full Name</label>
              <input type="text" className="input-field" placeholder="John Doe"
                value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div className="mb-4">
              <label className="label">Email</label>
              <input type="email" className="input-field" placeholder="admin@nawwa-code.com"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="mb-6">
              <label className="label">Password</label>
              <input type="password" className="input-field" placeholder="At least 8 characters"
                value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
              {loading ? 'Creating...' : 'Create Admin Account'}
            </button>
            <p className="text-center mt-4 text-sm text-gray-500">
              Already have an account? <a href="/login" className="text-nawwa-600 font-medium">Sign In</a>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
