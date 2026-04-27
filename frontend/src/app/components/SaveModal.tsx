import { useState } from 'react';
import { Save, X } from 'lucide-react';

interface SaveModalProps {
  currentName: string;
  nodeCount: number;
  connectionCount: number;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function SaveModal({ currentName, nodeCount, connectionCount, onSave, onClose }: SaveModalProps) {
  const [name, setName] = useState(currentName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSave(name.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)' }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-md">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
            <Save className="w-4.5 h-4.5 text-indigo-600" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1">
            <h2 style={{ fontSize: 16 }} className="font-semibold text-gray-900">Save Workflow</h2>
            <p style={{ fontSize: 12 }} className="text-gray-400">Save your workflow to browser storage</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label style={{ fontSize: 12 }} className="font-semibold text-gray-600 block mb-1.5">
              Workflow Name
            </label>
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="My Automation Workflow"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-gray-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
              style={{ fontSize: 14 }}
            />
          </div>

          {/* Stats */}
          <div className="flex gap-3">
            <div className="flex-1 px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-100">
              <div style={{ fontSize: 20 }} className="font-bold text-gray-800">{nodeCount}</div>
              <div style={{ fontSize: 11 }} className="text-gray-400 mt-0.5">Nodes</div>
            </div>
            <div className="flex-1 px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-100">
              <div style={{ fontSize: 20 }} className="font-bold text-gray-800">{connectionCount}</div>
              <div style={{ fontSize: 11 }} className="text-gray-400 mt-0.5">Connections</div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors font-medium"
              style={{ fontSize: 13 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-medium transition-colors flex items-center justify-center gap-2"
              style={{ fontSize: 13 }}
            >
              <Save className="w-3.5 h-3.5" />
              Save Workflow
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
