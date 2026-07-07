import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

interface ApiKey {
  id: string;
  name: string;
  key: string;
  created_at: string;
  last_used: string | null;
  active: boolean;
}

export default function ClientApiKeys() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [newKeyName, setNewKeyName] = useState('');
  const [showNewKey, setShowNewKey] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.setClientApiKey(localStorage.getItem('client_api_key') || '');
    loadKeys();
  }, []);

  const loadKeys = async () => {
    try {
      const { data } = await api.getClientApiKeys();
      setKeys(data.api_keys || []);
    } catch {
      toast.error('Failed to load API keys');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newKeyName.trim()) {
      toast.error('Please enter a name for the key');
      return;
    }
    setCreating(true);
    try {
      const { data } = await api.createClientApiKey(newKeyName);
      setShowNewKey(data.api_key);
      toast.success('API key created! Copy it now - you won\'t see it again.');
      setNewKeyName('');
      loadKeys();
    } catch {
      toast.error('Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this API key? This cannot be undone.')) return;
    try {
      await api.revokeClientApiKey(id);
      toast.success('API key revoked');
      loadKeys();
    } catch {
      toast.error('Failed to revoke key');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  if (loading) return <div className="flex justify-center py-12 text-gray-500">Loading API keys...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">API Keys</h1>

      {showNewKey && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <p className="text-green-800 font-medium mb-2">New API Key Created</p>
          <p className="text-sm text-green-700 mb-2">Copy this key now. You won't be able to see it again!</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-white px-3 py-2 rounded border border-green-300 text-sm font-mono break-all">
              {showNewKey}
            </code>
            <button onClick={() => copyToClipboard(showNewKey)} className="btn-secondary text-sm whitespace-nowrap">Copy</button>
          </div>
          <button onClick={() => setShowNewKey('')} className="text-sm text-green-700 mt-2 hover:underline">Dismiss</button>
        </div>
      )}

      <div className="card mb-6">
        <h2 className="text-lg font-semibold mb-4">Create New Key</h2>
        <div className="flex gap-3">
          <input
            className="input-field flex-1"
            placeholder="e.g., Production API Key"
            value={newKeyName}
            onChange={e => setNewKeyName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
          <button onClick={handleCreate} className="btn-primary whitespace-nowrap" disabled={creating}>
            {creating ? 'Creating...' : '+ Create Key'}
          </button>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Name</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Key</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Created</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm font-medium text-gray-900">{key.name}</td>
                  <td className="py-3 px-4">
                    <code className="text-sm font-mono text-gray-600 bg-gray-50 px-2 py-1 rounded">{key.key}</code>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-500">{new Date(key.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      key.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>{key.active ? 'Active' : 'Revoked'}</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {key.active && (
                      <button onClick={() => handleRevoke(key.id)} className="text-red-600 hover:text-red-700 text-sm">Revoke</button>
                    )}
                  </td>
                </tr>
              ))}
              {keys.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-gray-500">No API keys yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-6">
        <h2 className="text-lg font-semibold mb-3">How to Use</h2>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="font-medium text-gray-900 mb-1">cURL Example</p>
            <code className="text-xs block bg-gray-800 text-green-400 p-3 rounded">
              curl -X POST https://api.nawwa-code.com/v1/chat \<br/>
              &nbsp;&nbsp;-H "x-api-key: YOUR_API_KEY" \<br/>
              &nbsp;&nbsp;-H "Content-Type: application/json" \<br/>
              &nbsp;&nbsp;-d '{'{'}"question": "Hello, how are you?"{'}'}'
            </code>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="font-medium text-gray-900 mb-1">JavaScript</p>
            <code className="text-xs block bg-gray-800 text-green-400 p-3 rounded">
              const response = await fetch('https://api.nawwa-code.com/v1/chat', {'{'}
              <br/>&nbsp;&nbsp;method: 'POST',
              <br/>&nbsp;&nbsp;headers: {'{'}
              <br/>&nbsp;&nbsp;&nbsp;&nbsp;'x-api-key': 'YOUR_API_KEY',
              <br/>&nbsp;&nbsp;&nbsp;&nbsp;'Content-Type': 'application/json',
              <br/>&nbsp;&nbsp;{'}'},
              <br/>&nbsp;&nbsp;body: JSON.stringify({'\{'} question: 'Hello!' {'}'}),
              <br/>{'}'}).then(r =&gt; r.json());
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}
