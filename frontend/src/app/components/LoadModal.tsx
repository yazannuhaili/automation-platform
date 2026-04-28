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
      style={{ background: 'rgba(20,20,19,0.5)', backdropFilter: 'blur(4px)' }}
    >
      <div className="bg-[#faf9f5] dark:bg-[#1f1e1b] rounded-2xl shadow-2xl border border-[#e6dfd8] dark:border-white/[0.07] w-full max-w-lg transition-colors duration-200">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-[#e6dfd8] dark:border-white/[0.07]">
          <div className="w-9 h-9 rounded-xl bg-[#3b6fd4]/10 flex items-center justify-center shrink-0">
            <FolderOpen className="text-[#3b6fd4]" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1">
            <h2 style={{ fontSize: 16, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.01em', fontWeight: 500 }} className="text-[#141413] dark:text-[#faf9f5]">Load Workflow</h2>
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96]">
              {workflows.length} saved workflow{workflows.length !== 1 ? 's' : ''} found
            </p>
          </div>
          <button onClick={onClose} className="text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workflow list */}
        <div className="p-4 max-h-80 overflow-y-auto space-y-2">
          {workflows.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#efe9de] dark:bg-[#252320] flex items-center justify-center mb-3">
                <FolderOpen className="w-5 h-5 text-[#a09d96] dark:text-[#6c6a64]" />
              </div>
              <p style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }} className="font-medium text-[#6c6a64] dark:text-[#a09d96] mb-1">No saved workflows</p>
              <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64]">
                Use "Save" to store your workflow to browser storage
              </p>
            </div>
          ) : (
            workflows.map(wf => (
              <div
                key={wf.id}
                onClick={() => onLoad(wf)}
                className="group flex items-center gap-3 p-3.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] hover:border-[#3b6fd4]/30 dark:hover:border-[#3b6fd4]/30 hover:bg-[#eef3fd] dark:hover:bg-[#3b6fd4]/10 cursor-pointer transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-[#efe9de] dark:bg-[#252320] group-hover:bg-[#3b6fd4]/10 flex items-center justify-center shrink-0 transition-colors">
                  <Layers className="text-[#3b6fd4]" style={{ width: 18, height: 18 }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#141413] dark:text-[#faf9f5] truncate">{wf.name}</div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] flex items-center gap-1">
                      <Layers className="w-3 h-3" /> {wf.nodes.length} nodes
                    </span>
                    <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] flex items-center gap-1">
                      <Link2 className="w-3 h-3" /> {wf.connections.length} connections
                    </span>
                  </div>
                  <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#c8bfb2] dark:text-[#6c6a64] mt-0.5 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {formatDate(wf.updatedAt)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={e => handleDelete(wf.id, e)}
                    className="p-1.5 rounded-lg text-[#c8bfb2] dark:text-[#6c6a64] hover:text-[#c64545] hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-[#c8bfb2] dark:text-[#6c6a64] group-hover:text-[#3b6fd4] transition-colors" />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 pt-2 border-t border-[#e6dfd8] dark:border-white/[0.07]">
          <button
            onClick={onClose}
            className="w-full px-4 py-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors font-medium"
            style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}