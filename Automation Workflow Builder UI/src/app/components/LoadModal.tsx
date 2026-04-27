import { useState } from 'react';
import { FolderOpen, X, Trash2, Clock, Layers, Link2, ChevronRight } from 'lucide-react';
import type { SavedWorkflow } from '../types';

interface LoadModalProps {
  onLoad: (workflow: SavedWorkflow) => void;
  onClose: () => void;
}

export function LoadModal({ onLoad, onClose }: LoadModalProps) {
  const [workflows, setWorkflows] = useState<SavedWorkflow[]>(() => {
    try { return JSON.parse(localStorage.getItem('workflows') || '[]'); }
    catch { return []; }
  });

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = workflows.filter(w => w.id !== id);
    setWorkflows(updated);
    localStorage.setItem('workflows', JSON.stringify(updated));
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' · ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(4px)' }}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
            <FolderOpen className="w-4.5 h-4.5 text-indigo-600" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1">
            <h2 style={{ fontSize: 16 }} className="font-semibold text-gray-900">Load Workflow</h2>
            <p style={{ fontSize: 12 }} className="text-gray-400">
              {workflows.length} saved workflow{workflows.length !== 1 ? 's' : ''} found
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workflow list */}
        <div className="p-4 max-h-80 overflow-y-auto space-y-2">
          {workflows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mb-3">
                <FolderOpen className="w-5 h-5 text-gray-400" />
              </div>
              <p style={{ fontSize: 13 }} className="font-medium text-gray-500 mb-1">No saved workflows</p>
              <p style={{ fontSize: 12 }} className="text-gray-400">
                Use "Save" to store your workflow to browser storage
              </p>
            </div>
          ) : (
            workflows.map(wf => (
              <div
                key={wf.id}
                onClick={() => onLoad(wf)}
                className="group flex items-center gap-3 p-3.5 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50 cursor-pointer transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 group-hover:bg-indigo-100 flex items-center justify-center shrink-0 transition-colors">
                  <Layers className="w-4.5 h-4.5 text-indigo-500" style={{ width: 18, height: 18 }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 13 }} className="font-semibold text-gray-800 truncate">{wf.name}</div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span style={{ fontSize: 11 }} className="text-gray-400 flex items-center gap-1">
                      <Layers className="w-3 h-3" /> {wf.nodes.length} nodes
                    </span>
                    <span style={{ fontSize: 11 }} className="text-gray-400 flex items-center gap-1">
                      <Link2 className="w-3 h-3" /> {wf.connections.length} connections
                    </span>
                  </div>
                  <div style={{ fontSize: 10 }} className="text-gray-300 mt-0.5 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {formatDate(wf.updatedAt)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={e => handleDelete(wf.id, e)}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 transition-colors" />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 pt-2 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors font-medium"
            style={{ fontSize: 13 }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
