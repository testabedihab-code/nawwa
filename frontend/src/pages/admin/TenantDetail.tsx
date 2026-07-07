import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

function ShieldCheckIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516 11.209 11.209 0 01-7.877-3.08zM11.25 7.5a.75.75 0 00-1.5 0v4.5a.75.75 0 00.75.75h3.75a.75.75 0 000-1.5H11.25V7.5z" clipRule="evenodd"/></svg>; }
function GlobeIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>; }
function KeyIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M15.75 1.5a6.75 6.75 0 00-6.651 7.906c.067.39-.032.717-.221.906l-6.5 6.499a.75.75 0 00-.378.66v2.25c0 .414.336.75.75.75H4.5a.75.75 0 00.75-.75v-.75h.75c.414 0 .75-.336.75-.75v-.75h.75a.75.75 0 00.664-.438l.877-1.754 3.307-3.308a.75.75 0 00.221-.906A6.75 6.75 0 0015.75 1.5zm0 3a.75.75 0 000 1.5A2.25 2.25 0 0118 8.25a.75.75 0 001.5 0 3.75 3.75 0 00-3.75-3.75z" clipRule="evenodd"/></svg>; }
function LockClosedIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z" clipRule="evenodd"/></svg>; }
function CheckIcon() { return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd"/></svg>; }
function ProviderGroqIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15l-4-4 1.41-1.41L11 14.17l6.59-6.59L19 9l-8 8z"/></svg>; }
function ProviderCerebrasIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>; }
function ProviderGeminiIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>; }
function ProviderOpenRouterIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>; }

export default function AdminTenantDetail() {
  const { id } = useParams<{ id: string }>();
  const [tenant, setTenant] = useState<any>(null);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [savingKeys, setSavingKeys] = useState(false);
  const [form, setForm] = useState<any>({});
  const [keyForm, setKeyForm] = useState<any>({});

  useEffect(() => { if (id) loadTenant(); }, [id]);

  const loadTenant = async () => {
    try {
      const { data } = await api.getTenant(id!);
      setTenant(data.tenant);
      setApiKeys(data.apiKeys || []);
      const cfg = data.tenant.config || {};
      setForm({
        name: data.tenant.name || '',
        company: data.tenant.company || '',
        plan: data.tenant.plan || 'free',
        status: data.tenant.status || 'active',
      });
      setKeyForm({
        useGlobalKeys: cfg.useGlobalKeys !== false,
        groq: cfg.apiKeys?.groq || '',
        cerebras: cfg.apiKeys?.cerebras || '',
        gemini: cfg.apiKeys?.gemini || '',
        openrouter: cfg.apiKeys?.openrouter || '',
      });
    } catch {
      toast.error('Failed to load tenant');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateTenant(id!, form);
      toast.success('Tenant updated');
      setEditing(false);
      loadTenant();
    } catch {
      toast.error('Failed to update tenant');
    }
  };

  const handleSaveApiKeys = async () => {
    setSavingKeys(true);
    try {
      const configUpdate: any = {
        config: {
          ...(tenant.config || {}),
          useGlobalKeys: keyForm.useGlobalKeys,
          apiKeys: keyForm.useGlobalKeys
            ? {}
            : {
                groq: keyForm.groq || undefined,
                cerebras: keyForm.cerebras || undefined,
                gemini: keyForm.gemini || undefined,
                openrouter: keyForm.openrouter || undefined,
              },
        },
      };
      await api.updateTenant(id!, configUpdate);
      toast.success('API configuration saved');
      loadTenant();
    } catch {
      toast.error('Failed to save API configuration');
    } finally {
      setSavingKeys(false);
    }
  };

  const handleCreateKey = async () => {
    try {
      const { data } = await api.createTenantApiKey(id!);
      toast.success(`New API Key: ${data.api_key}`);
      loadTenant();
    } catch {
      toast.error('Failed to create key');
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Revoke this API key?')) return;
    try {
      await api.revokeTenantApiKey(id!, keyId);
      toast.success('API key revoked');
      loadTenant();
    } catch {
      toast.error('Failed to revoke key');
    }
  };

  if (loading) return <div className="flex justify-center py-12 text-gray-500">Loading...</div>;
  if (!tenant) return <div className="flex justify-center py-12 text-red-500">Tenant not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <Link to="/admin/tenants" className="text-gray-400 hover:text-white transition-colors">&larr; Back</Link>
        <h1 className="text-2xl font-bold text-white">{tenant.name || 'Tenant'}</h1>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          tenant.plan === 'free' ? 'bg-green-900/50 text-green-300 border border-green-700/50' :
          tenant.plan === 'pro' ? 'bg-blue-900/50 text-blue-300 border border-blue-700/50' :
          'bg-purple-900/50 text-purple-300 border border-purple-700/50'
        }`}>{tenant.plan}</span>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          tenant.status === 'active' ? 'bg-green-900/50 text-green-300 border border-green-700/50' :
          'bg-red-900/50 text-red-300 border border-red-700/50'
        }`}>{tenant.status}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-indigo-400"><path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd"/></svg>
                Tenant Information
              </h2>
              <button onClick={() => setEditing(!editing)} className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                {editing ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editing ? (
              <form onSubmit={handleUpdate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Company Name</label>
                    <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Company</label>
                    <input className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Plan</label>
                    <select className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value })}>
                      <option value="free">Free</option>
                      <option value="pro">Pro</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                    <select className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                      <option value="trial">Trial</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all hover:shadow-lg hover:shadow-indigo-500/25">Save Changes</button>
              </form>
            ) : (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-400">Email:</span> <span className="font-medium text-gray-200">{tenant.email}</span></div>
                <div><span className="text-gray-400">Company:</span> <span className="font-medium text-gray-200">{tenant.company || 'N/A'}</span></div>
                <div><span className="text-gray-400">Plan:</span> <span className="font-medium text-gray-200 capitalize">{tenant.plan}</span></div>
                <div><span className="text-gray-400">Status:</span> <span className="font-medium text-gray-200 capitalize">{tenant.status}</span></div>
              </div>
            )}
          </div>

          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-6">
              <KeyIcon />
              <h2 className="text-lg font-semibold text-white">API Key Management</h2>
            </div>

            <div className="space-y-4">
              <label
                className={`relative flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                  keyForm.useGlobalKeys
                    ? 'border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/10'
                    : 'border-gray-600 bg-gray-700/30 hover:border-gray-500'
                }`}
                onClick={() => setKeyForm({ ...keyForm, useGlobalKeys: true })}
              >
                <div className={`flex-shrink-0 w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center transition-all ${
                  keyForm.useGlobalKeys ? 'border-indigo-400 bg-indigo-500' : 'border-gray-500'
                }`}>
                  {keyForm.useGlobalKeys && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <GlobeIcon />
                    <span className="font-medium text-white">Use Global Keys</span>
                    {tenant.config?.useGlobalKeys === true && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-900/50 text-indigo-300 border border-indigo-700/50">Active</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400 mt-1 leading-relaxed">
                    Uses the platform's shared API keys from environment configuration. All tenants on this mode share the total daily rate limits of the global keys. Recommended for most tenants.
                  </p>
                </div>
              </label>

              <label
                className={`relative flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                  !keyForm.useGlobalKeys
                    ? 'border-amber-500 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                    : 'border-gray-600 bg-gray-700/30 hover:border-gray-500'
                }`}
                onClick={() => setKeyForm({ ...keyForm, useGlobalKeys: false })}
              >
                <div className={`flex-shrink-0 w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center transition-all ${
                  !keyForm.useGlobalKeys ? 'border-amber-400 bg-amber-500' : 'border-gray-500'
                }`}>
                  {!keyForm.useGlobalKeys && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <LockClosedIcon />
                    <span className="font-medium text-white">Use Private Keys (Isolated)</span>
                    {tenant.config?.useGlobalKeys === false && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-900/50 text-amber-300 border border-amber-700/50">Active</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400 mt-1 leading-relaxed">
                    Tenant uses its own dedicated API keys. Fully isolated from other tenants. Daily limits depend solely on the provided keys. Failover switches between this tenant's own keys only.
                  </p>
                </div>
              </label>
            </div>

            {!keyForm.useGlobalKeys && (
              <div className="mt-6 space-y-4 transition-all duration-300">
                <p className="text-sm text-gray-400 flex items-center gap-2">
                  <ShieldCheckIcon />
                  Enter the tenant's private API keys below. All fields are optional — only fill the providers you want to enable.
                </p>

                <div className="space-y-3">
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                      <ProviderGroqIcon />
                      Groq API Key
                    </label>
                    <input
                      className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                      placeholder="gsk_..."
                      value={keyForm.groq}
                      onChange={e => setKeyForm({ ...keyForm, groq: e.target.value })}
                    />
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                      <ProviderCerebrasIcon />
                      Cerebras API Key
                    </label>
                    <input
                      className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                      placeholder="cerebras_..."
                      value={keyForm.cerebras}
                      onChange={e => setKeyForm({ ...keyForm, cerebras: e.target.value })}
                    />
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                      <ProviderGeminiIcon />
                      Google Gemini API Key
                    </label>
                    <input
                      className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                      placeholder="AIza..."
                      value={keyForm.gemini}
                      onChange={e => setKeyForm({ ...keyForm, gemini: e.target.value })}
                    />
                  </div>
                  <div className="group">
                    <label className="block text-sm font-medium text-gray-300 mb-1.5 flex items-center gap-2">
                      <ProviderOpenRouterIcon />
                      OpenRouter API Key
                    </label>
                    <input
                      className="w-full bg-gray-700/50 border border-gray-600 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
                      placeholder="sk-or-..."
                      value={keyForm.openrouter}
                      onChange={e => setKeyForm({ ...keyForm, openrouter: e.target.value })}
                    />
                  </div>
                </div>

                <button
                  onClick={handleSaveApiKeys}
                  disabled={savingKeys}
                  className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all hover:shadow-lg hover:shadow-amber-500/25 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                >
                  {savingKeys ? (
                    <>Saving...</>
                  ) : (
                    <><CheckIcon /> Save Private Keys</>
                  )}
                </button>
              </div>
            )}

            {keyForm.useGlobalKeys && (
              <div className="mt-4 p-4 bg-gray-700/30 rounded-lg border border-gray-600/50">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <GlobeIcon />
                  <span>This tenant will use the platform's global API keys and share rate limits with other tenants in this mode.</span>
                </div>
                <button
                  onClick={handleSaveApiKeys}
                  disabled={savingKeys}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all hover:shadow-lg hover:shadow-indigo-500/25 disabled:opacity-50 disabled:cursor-not-allowed mt-3"
                >
                  {savingKeys ? (
                    <>Saving...</>
                  ) : (
                    <><CheckIcon /> Confirm Global Keys Mode</>
                  )}
                </button>
              </div>
            )}
          </div>

          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-indigo-400"><path fillRule="evenodd" d="M15.75 1.5a6.75 6.75 0 00-6.651 7.906c.067.39-.032.717-.221.906l-6.5 6.499a.75.75 0 00-.378.66v2.25c0 .414.336.75.75.75H4.5a.75.75 0 00.75-.75v-.75h.75c.414 0 .75-.336.75-.75v-.75h.75a.75.75 0 00.664-.438l.877-1.754 3.307-3.308a.75.75 0 00.221-.906A6.75 6.75 0 0015.75 1.5zm0 3a.75.75 0 000 1.5A2.25 2.25 0 0118 8.25a.75.75 0 001.5 0 3.75 3.75 0 00-3.75-3.75z" clipRule="evenodd"/></svg>
                API Keys
              </h2>
              <button onClick={handleCreateKey} className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white text-sm py-1.5 px-3 rounded-lg transition-all hover:shadow-lg hover:shadow-indigo-500/25">+ Generate Key</button>
            </div>
            <div className="space-y-2">
              {apiKeys.map((key: any) => (
                <div key={key.id} className="flex items-center justify-between py-2.5 px-3 bg-gray-700/30 rounded-lg border border-gray-600/50">
                  <div>
                    <p className="text-sm font-mono text-gray-200">{key.key || 'N/A'}</p>
                    <p className="text-xs text-gray-400">{key.name} · {key.active ? <span className="text-green-400">Active</span> : <span className="text-red-400">Revoked</span>}</p>
                  </div>
                  {key.active && (
                    <button onClick={() => handleRevokeKey(key.id)} className="text-red-400 hover:text-red-300 text-sm transition-colors">Revoke</button>
                  )}
                </div>
              ))}
              {apiKeys.length === 0 && <p className="text-gray-500 text-sm">No API keys generated yet.</p>}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-indigo-400"><path fillRule="evenodd" d="M2.25 2.25a.75.75 0 000 1.5H3v10.5a3 3 0 003 3h1.21l-1.172 3.234a.75.75 0 001.424.474l.944-2.578 2.734.198 1.05 2.25a.75.75 0 101.342-.67l-.75-1.611 2.419-1.447 1.837 1.558a.75.75 0 101.048-1.073l-2.25-2.25a.75.75 0 00-.939-.134l-2.633 1.58-2.394-.174.173-.481H6a1.5 1.5 0 01-1.5-1.5V3.75h16.5a.75.75 0 000-1.5H2.25z" clipRule="evenodd"/></svg>
              Quick Actions
            </h2>
            <div className="space-y-2">
              <button onClick={handleCreateKey} className="w-full text-left px-4 py-2.5 bg-gray-700/30 hover:bg-gray-700/50 rounded-lg text-sm font-medium text-gray-200 transition-all border border-gray-600/50 hover:border-gray-500">Generate New API Key</button>
              <Link to={`/client?tenant=${id}`} className="block px-4 py-2.5 bg-gray-700/30 hover:bg-gray-700/50 rounded-lg text-sm font-medium text-gray-200 transition-all border border-gray-600/50 hover:border-gray-500">View as Client Dashboard</Link>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-indigo-400"><path d="M18.375 2.25c-1.035 0-1.875.84-1.875 1.875v15.75c0 1.035.84 1.875 1.875 1.875h.75c1.035 0 1.875-.84 1.875-1.875V4.125c0-1.036-.84-1.875-1.875-1.875h-.75zM9.75 8.625c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v11.25c0 1.035-.84 1.875-1.875 1.875h-.75a1.875 1.875 0 01-1.875-1.875V8.625zM3 13.125c0-1.036.84-1.875 1.875-1.875h.75c1.036 0 1.875.84 1.875 1.875v6.75c0 1.035-.84 1.875-1.875 1.875h-.75A1.875 1.875 0 013 19.875v-6.75z"/></svg>
              Daily Usage
            </h2>
            <div className="text-center py-4">
              <p className="text-4xl font-bold text-indigo-400">{tenant.usage?.todayRequests || 0}</p>
              <p className="text-sm text-gray-400 mt-1">requests today</p>
            </div>
            <div className="border-t border-gray-700/50 pt-3 text-sm text-gray-400">
              <p>Total: {tenant.usage?.totalRequests || 0}</p>
              <p>Limit: {tenant.plan === 'free' ? 100 : tenant.plan === 'pro' ? 1000 : 10000}/day</p>
            </div>
          </div>

          <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 backdrop-blur-sm">
            <h2 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-indigo-400"><path fillRule="evenodd" d="M12.516 2.17a.75.75 0 00-1.032 0 11.209 11.209 0 01-7.877 3.08.75.75 0 00-.722.515A12.74 12.74 0 002.25 9.75c0 5.942 4.064 10.933 9.563 12.348a.749.749 0 00.374 0c5.499-1.415 9.563-6.406 9.563-12.348 0-1.39-.223-2.73-.635-3.985a.75.75 0 00-.722-.516 11.209 11.209 0 01-7.877-3.08z" clipRule="evenodd"/></svg>
              API Mode
            </h2>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                tenant.config?.useGlobalKeys !== false
                  ? 'bg-indigo-900/50 text-indigo-300 border border-indigo-700/50'
                  : 'bg-amber-900/50 text-amber-300 border border-amber-700/50'
              }`}>
                {tenant.config?.useGlobalKeys !== false ? 'Global Keys' : 'Private Keys'}
              </span>
              <span className="text-xs text-gray-500">{tenant.config?.useGlobalKeys !== false ? 'Shared' : 'Isolated'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
