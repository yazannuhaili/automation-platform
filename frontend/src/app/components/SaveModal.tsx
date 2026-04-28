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
      style={{ background: 'rgba(20,20,19,0.5)', backdropFilter: 'blur(4px)' }}
    >
      <div className="bg-[#faf9f5] dark:bg-[#1f1e1b] rounded-2xl shadow-2xl border border-[#e6dfd8] dark:border-white/[0.07] w-full max-w-md transition-colors duration-200">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-[#e6dfd8] dark:border-white/[0.07]">
          <div className="w-9 h-9 rounded-xl bg-[#3b6fd4]/10 dark:bg-[#3b6fd4]/10 flex items-center justify-center shrink-0">
            <Save className="text-[#3b6fd4]" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1">
            <h2 style={{ fontSize: 16, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.01em', fontWeight: 500 }} className="text-[#141413] dark:text-[#faf9f5]">Save Workflow</h2>
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96]">Save your workflow to browser storage</p>
          </div>
          <button onClick={onClose} className="text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#6c6a64] dark:text-[#a09d96] block mb-1.5">
              Workflow Name
            </label>
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="My Automation Workflow"
              className="w-full px-3 py-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] text-[#141413] dark:text-[#faf9f5] placeholder:text-[#c8bfb2] dark:placeholder:text-[#6c6a64] outline-none focus:border-[#3b6fd4] dark:focus:border-[#3b6fd4] focus:ring-2 focus:ring-[#3b6fd4]/10 transition-all"
              style={{ fontSize: 14, fontFamily: 'Inter, sans-serif' }}
            />
          </div>

          {/* Stats */}
          <div className="flex gap-3">
            <div className="flex-1 px-3 py-2.5 rounded-xl bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07]">
              <div style={{ fontSize: 20, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em' }} className="text-[#141413] dark:text-[#faf9f5]">{nodeCount}</div>
              <div style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5">Nodes</div>
            </div>
            <div className="flex-1 px-3 py-2.5 rounded-xl bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07]">
              <div style={{ fontSize: 20, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em' }} className="text-[#141413] dark:text-[#faf9f5]">{connectionCount}</div>
              <div style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5">Connections</div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors font-medium"
              style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#3b6fd4] hover:bg-[#2d56a8] disabled:bg-[#e6dfd8] disabled:text-[#a09d96] text-white font-medium transition-colors flex items-center justify-center gap-2"
              style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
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