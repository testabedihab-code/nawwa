import { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import { api } from '../../lib/api';

interface Document {
  id: string;
  filename: string;
  mime_type: string;
  size: number;
  uploaded_at: string;
  status: string;
  chunks: number;
}

export default function ClientDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api.setClientApiKey(localStorage.getItem('client_api_key') || '');
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const { data } = await api.getDocuments();
      setDocuments(data.documents || []);
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setUploading(true);
    for (const file of acceptedFiles) {
      try {
        await api.uploadDocument(file, (progress) => {
          if (progress === 100) toast.success(`Uploaded: ${file.name}`);
        });
        toast.success(`${file.name} processed successfully`);
        loadDocuments();
      } catch (err: any) {
        toast.error(err.response?.data?.error || `Failed to upload ${file.name}`);
      }
    }
    setUploading(false);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    maxSize: 10 * 1024 * 1024,
    disabled: uploading,
  });

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      await api.deleteDocument(id);
      toast.success('Document deleted');
      loadDocuments();
    } catch {
      toast.error('Failed to delete document');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString();
  };

  if (loading) return <div className="flex justify-center py-12 text-gray-500">Loading documents...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Documents (RAG)</h1>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors mb-6 ${
          isDragActive
            ? 'border-nawwa-500 bg-nawwa-50'
            : 'border-gray-300 hover:border-gray-400 bg-white'
        } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="text-4xl mb-3">📄</div>
        {uploading ? (
          <p className="text-gray-600">Uploading and processing...</p>
        ) : isDragActive ? (
          <p className="text-nawwa-600 font-medium">Drop files here...</p>
        ) : (
          <div>
            <p className="text-gray-700 font-medium">Drop documents here or click to browse</p>
            <p className="text-gray-500 text-sm mt-1">PDF, TXT, DOCX, XLSX (max 10MB each)</p>
          </div>
        )}
      </div>

      {documents.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Filename</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Type</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Size</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Chunks</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Uploaded</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">{doc.filename}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">{doc.mime_type?.split('/').pop()?.toUpperCase()}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">{formatSize(doc.size)}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">{doc.chunks || 0}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        doc.status === 'ready' ? 'bg-green-100 text-green-800' :
                        doc.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>{doc.status}</span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-500">{formatDate(doc.uploaded_at)}</td>
                    <td className="py-3 px-4 text-right">
                      <button onClick={() => handleDelete(doc.id, doc.filename)} className="text-red-600 hover:text-red-700 text-sm">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {documents.length === 0 && (
        <div className="card text-center py-8">
          <p className="text-gray-500">No documents uploaded yet.</p>
          <p className="text-gray-400 text-sm mt-1">Upload PDFs, Word docs, or Excel files to enable RAG.</p>
        </div>
      )}
    </div>
  );
}
