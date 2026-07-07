import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

interface Tenant {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: string;
  status: string;
  createdAt: { _seconds: number };
}

function GlobeIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>; }
function LockClosedIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd"/></svg>; }
function CheckIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd"/></svg>; }
function ShieldCheckIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516 11.209 11.209 0 01-7.877-3.08zM11.25 7.5a.75.75 0 00-1.5 0v4.5a.75.75 0 00.75.75h3.75a.75.75 0 000-1.5H11.25V7.5z" clipRule="evenodd"/></svg>; }
function ProviderGroqIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-amber-400"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-4-4 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z"/></svg>; }
function ProviderCerebrasIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-amber-400"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>; }
function ProviderGeminiIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-amber-400"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>; }
function ProviderOpenRouterIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-amber-400"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>; }

export default function AdminTenants() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', company: '', plan: 'free', useGlobalKeys: true,
    groq: '', cerebras: '', gemini: '', openrouter: '',
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => { loadTenants(); }, []);

  const loadTenants = async () => {
    try {
      const { data } = await api.getTenants({ limit: 100 });
      setTenants(data.tenants);
      setTotal(data.total);
    } catch (err) {
      toast.error('Failed to load tenants');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { name, email, company, plan, useGlobalKeys } = form;
      const { data } = await api.createTenant({
        name, email, company, plan,
        config: {
          useGlobalKeys,
          apiKeys: useGlobalKeys
            ? {}
            : {
                groq: form.groq.trim() || undefined,
                cerebras: form.cerebras.trim() || undefined,
                gemini: form.gemini.trim() || undefined,
                openrouter: form.openrouter.trim() || undefined,
              },
        },
      });
      toast.success(`Tenant created! API Key: ${data.api_key}`);
      setShowCreate(false);
      setForm({
        name: '', email: '', company: '', plan: 'free', useGlobalKeys: true,
        groq: '', cerebras: '', gemini: '', openrouter: '',
      });
      loadTenants();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create tenant');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Suspend tenant "${name}"? This will revoke all API keys.`)) return;
    try {
      await api.deleteTenant(id);
      toast.success('Tenant suspended');
      loadTenants();
    } catch {
      toast.error('Failed to suspend tenant');
    }
  };

  const formatDate = (ts: { _seconds: number }) => {
    if (!ts) return 'N/A';
    return new Date(ts._seconds * 1000).toLocaleDateString();
  };

  if (loading) return <div className="flex justify-center py-12"><div className="text-gray-500">Loading tenants...</div></div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Tenants ({total})</h1>
        <button onClick={() => setShowCreate(!showCreate)} className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all hover:shadow-lg hover:shadow-indigo-500/25">
          {showCreate ? 'Cancel' : '+ New Tenant'}
        </button>
      </div>

      {showCreate && (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Create New Tenant</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Company Name *</label>
              <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" placeholder="Acme Corp" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Email *</label>
              <input type="email" className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" placeholder="admin@acme.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Company</label>
              <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" placeholder="Acme Corporation" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Plan</label>
              <select className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value })}>
                <option value="free">Free (100 req/day)</option>
                <option value="pro">Pro (1000 req/day)</option>
                <option value="enterprise">Enterprise (10000 req/day)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-300 mb-2">API Key Mode</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                    form.useGlobalKeys
                      ? 'border-indigo-500 bg-indigo-500/10'
                      : 'border-gray-600 bg-gray-700/30 hover:border-gray-500'
                  }`}
                  onClick={() => setForm({ ...form, useGlobalKeys: true })}
                >
                  <div className={`flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    form.useGlobalKeys ? 'border-indigo-400 bg-indigo-500' : 'border-gray-500'
                  }`}>
                    {form.useGlobalKeys && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  <GlobeIcon />
                  <span className="text-sm text-gray-200">Global Keys</span>
                </label>
                <label
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                    !form.useGlobalKeys
                      ? 'border-amber-500 bg-amber-500/10'
                      : 'border-gray-600 bg-gray-700/30 hover:border-gray-500'
                  }`}
                  onClick={() => setForm({ ...form, useGlobalKeys: false })}
                >
                  <div className={`flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    !form.useGlobalKeys ? 'border-amber-400 bg-amber-500' : 'border-gray-500'
                  }`}>
                    {!form.useGlobalKeys && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                  <LockClosedIcon />
                  <span className="text-sm text-gray-200">Private Keys</span>
                </label>
              </div>
            </div>

            {!form.useGlobalKeys && (
              <div className="md:col-span-2 space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-4 transition-all duration-300">
                <p className="text-sm text-gray-400 flex items-center gap-2">
                  <ShieldCheckIcon />
                  Enter the tenant's private API keys. All fields are optional — fill only the providers you want to enable. This tenant will be fully isolated with its own daily limits.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2"><ProviderGroqIcon /> Groq API Key</label>
                    <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all font-mono text-sm" placeholder="gsk_..." value={form.groq} onChange={e => setForm({ ...form, groq: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2"><ProviderCerebrasIcon /> Cerebras API Key</label>
                    <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all font-mono text-sm" placeholder="csk-..." value={form.cerebras} onChange={e => setForm({ ...form, cerebras: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2"><ProviderGeminiIcon /> Google Gemini API Key</label>
                    <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all font-mono text-sm" placeholder="AIza..." value={form.gemini} onChange={e => setForm({ ...form, gemini: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2"><ProviderOpenRouterIcon /> OpenRouter API Key</label>
                    <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all font-mono text-sm" placeholder="sk-or-..." value={form.openrouter} onChange={e => setForm({ ...form, openrouter: e.target.value })} />
                  </div>
                </div>
              </div>
            )}

            <div className="md:col-span-2">
              <button type="submit" className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all hover:shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50" disabled={creating}>
                {creating ? 'Creating...' : 'Create Tenant & Generate Key'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700/50 bg-gray-800/80">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Company</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Email</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Plan</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">Created</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((tenant) => (
                <tr key={tenant.id} className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors">
                  <td className="py-3 px-4">
                    <Link to={`/admin/tenants/${tenant.id}`} className="text-indigo-400 hover:text-indigo-300 font-medium">
                      {tenant.name || 'Unnamed'}
                    </Link>
                    {tenant.company && <p className="text-xs text-gray-500">{tenant.company}</p>}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-400">{tenant.email}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      tenant.plan === 'free' ? 'bg-green-900/50 text-green-300 border border-green-700/50' :
                      tenant.plan === 'pro' ? 'bg-blue-900/50 text-blue-300 border border-blue-700/50' :
                      'bg-purple-900/50 text-purple-300 border border-purple-700/50'
                    }`}>{tenant.plan}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      tenant.status === 'active' ? 'bg-green-900/50 text-green-300 border border-green-700/50' : 'bg-red-900/50 text-red-300 border border-red-700/50'
                    }`}>{tenant.status}</span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-500">{formatDate(tenant.createdAt as any)}</td>
                  <td className="py-3 px-4 text-right">
                    <Link to={`/admin/tenants/${tenant.id}`} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium mr-3 transition-colors">View</Link>
                    <button onClick={() => handleDelete(tenant.id, tenant.name)} className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors">Suspend</button>
                  </td>
                </tr>
              ))}
              {tenants.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-gray-500">No tenants yet. Create your first one!</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
