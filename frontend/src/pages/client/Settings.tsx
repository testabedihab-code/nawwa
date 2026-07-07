import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

export default function ClientSettings() {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [ragEnabled, setRagEnabled] = useState(false);
  const [primaryColor, setPrimaryColor] = useState('#2563eb');

  useEffect(() => {
    api.setClientApiKey(localStorage.getItem('client_api_key') || '');
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const { data } = await api.getClientConfig();
      setConfig(data);
      setSystemPrompt(data.system_prompt || '');
      setRagEnabled(data.rag_enabled || false);
      setPrimaryColor(data.branding?.primaryColor || '#2563eb');
    } catch {
      toast.error('Failed to load configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateClientConfig({
        system_prompt: systemPrompt,
        rag_enabled: ragEnabled,
        branding: { primaryColor },
      });
      toast.success('Settings saved!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12 text-gray-500">Loading settings...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      <div className="space-y-6 max-w-2xl">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">AI Personality</h2>
          <div className="mb-4">
            <label className="label">System Prompt</label>
            <p className="text-xs text-gray-500 mb-2">This defines how the AI behaves when responding to your users.</p>
            <textarea
              className="input-field h-32 resize-none font-mono text-sm"
              value={systemPrompt}
              onChange={e => setSystemPrompt(e.target.value)}
              placeholder="You are a helpful AI assistant..."
              maxLength={2000}
            />
            <p className="text-xs text-gray-400 mt-1">{systemPrompt.length}/2000 characters</p>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">RAG (Retrieval Augmented Generation)</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">Enable Document Search</p>
              <p className="text-sm text-gray-500">When enabled, uploaded documents will be searched and used as context for AI responses.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={ragEnabled} onChange={e => setRagEnabled(e.target.checked)} />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-nawwa-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-nawwa-600" />
            </label>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Branding</h2>
          <div>
            <label className="label">Primary Color</label>
            <div className="flex items-center gap-3">
              <input type="color" className="w-10 h-10 rounded cursor-pointer border border-gray-300" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} />
              <span className="text-sm font-mono text-gray-600">{primaryColor}</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">This color will be used in the dashboard UI.</p>
          </div>
        </div>

        <button onClick={handleSave} className="btn-primary px-8" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>

        {config && (
          <div className="card">
            <h2 className="text-lg font-semibold mb-3">Current Configuration</h2>
            <pre className="text-xs bg-gray-50 p-3 rounded-lg overflow-x-auto">
              {JSON.stringify(config, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
