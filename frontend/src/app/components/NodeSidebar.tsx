import { useState } from 'react';
import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
  Search, Layers, ChevronDown, GripVertical, Plus, Sparkles, ArrowRight,
} from 'lucide-react';
import { NODE_DEFINITIONS } from '../constants';

const ICON_MAP: Record<string, React.ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
};

const CATEGORY_META: Record<string, { color: string; bg: string; border: string }> = {
  Trigger:     { color: '#3b6fd4', bg: '#eef3fd',  border: '#3b6fd420' },
  Output:      { color: '#6366f1', bg: '#eef2ff',  border: '#6366f120' },
  Control:     { color: '#e8a55a', bg: '#fdf5e6',  border: '#e8a55a20' },
  Data:        { color: '#5db8a6', bg: '#edf8f6',  border: '#5db8a620' },
  Text:        { color: '#5db872', bg: '#ecfdf5',  border: '#5db87220' },
  Integration: { color: '#8e8b82', bg: '#f5f0e8',  border: '#8e8b8220' },
};

interface NodeSidebarProps {
  onTapAdd?: (type: string) => void;
  onClose?: () => void;
  onBuildWithAI?: () => void;
}

export function NodeSidebar({ onTapAdd, onClose, onBuildWithAI }: NodeSidebarProps) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filtered = NODE_DEFINITIONS.filter(d =>
    d.label.toLowerCase().includes(query.toLowerCase()) ||
    d.description.toLowerCase().includes(query.toLowerCase()) ||
    d.category.toLowerCase().includes(query.toLowerCase())
  );

  const categories = [...new Set(NODE_DEFINITIONS.map(d => d.category))];
  const toggleCategory = (cat: string) =>
    setCollapsed(prev => ({ ...prev, [cat]: !prev[cat] }));

  const isMobileSheet = !!onTapAdd;

  return (
    <aside className="flex flex-col bg-[#faf9f5] dark:bg-[#181715] border-r border-[#e6dfd8] dark:border-white/[0.07] shrink-0 overflow-hidden transition-colors duration-200 w-full md:w-[256px]">

      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#e6dfd8] dark:border-white/[0.07]">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-3.5 h-3.5 text-[#a09d96] dark:text-[#6c6a64]" />
          <span
            style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }}
            className="font-semibold text-[#6c6a64] dark:text-[#a09d96] uppercase flex-1"
          >
            Node Library
          </span>
          <span
            style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }}
            className="px-1.5 py-0.5 rounded-md bg-[#efe9de] dark:bg-[#3b6fd4]/15 text-[#3b6fd4] font-semibold"
          >
            {NODE_DEFINITIONS.length}
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#a09d96] dark:text-[#6c6a64]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search nodes…"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#252320] text-[#3d3d3a] dark:text-[#faf9f5] placeholder:text-[#a09d96] dark:placeholder:text-[#6c6a64] outline-none focus:border-[#3b6fd4] dark:focus:border-[#3b6fd4] focus:bg-[#faf9f5] dark:focus:bg-[#1f1e1b] transition-colors"
            style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
          />
        </div>

        {isMobileSheet && (
          <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] mt-2 text-center">
            Tap a node to add it to the canvas
          </p>
        )}
      </div>

      {/* Build with AI CTA */}
      {!query && (
        <div className="px-3 pt-3 pb-1">
          <button
            onClick={() => { onBuildWithAI?.(); onClose?.(); }}
            className="group w-full flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-[#3b6fd4]/8 to-[#3b6fd4]/4 dark:from-[#3b6fd4]/15 dark:to-[#3b6fd4]/8 border border-[#3b6fd4]/20 dark:border-[#3b6fd4]/30 hover:border-[#3b6fd4]/40 dark:hover:border-[#3b6fd4]/50 hover:from-[#3b6fd4]/12 hover:to-[#3b6fd4]/6 transition-all"
          >
            <div className="w-8 h-8 rounded-lg bg-[#3b6fd4] flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1 text-left min-w-0">
              <div style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#3b6fd4]">
                Build with AI
              </div>
              <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96] mt-0.5">
                Describe your workflow in plain language
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#3b6fd4] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        </div>
      )}

      {/* Node list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {categories.map(cat => {
          const defs = filtered.filter(d => d.category === cat);
          if (defs.length === 0) return null;
          const isCollapsed = collapsed[cat];
          const meta = CATEGORY_META[cat] || { color: '#a09d96', bg: '#f5f0e8', border: '#a09d9630' };

          return (
            <div key={cat}>
              <button
                className="flex items-center gap-1.5 mb-2 px-1 w-full group"
                onClick={() => toggleCategory(cat)}
              >
                <ChevronDown
                  className="w-3 h-3 text-[#a09d96] dark:text-[#6c6a64] transition-transform duration-150"
                  style={{ transform: isCollapsed ? 'rotate(-90deg)' : undefined }}
                />
                <span style={{ fontSize: 11, color: meta.color, fontFamily: 'Inter, sans-serif', letterSpacing: '0.08em' }} className="font-semibold uppercase">
                  {cat}
                </span>
                <span style={{ fontSize: 9 }} className="ml-auto text-[#c8bfb2] dark:text-[#6c6a64] font-medium tabular-nums">
                  {defs.length}
                </span>
              </button>

              {!isCollapsed && (
                <div className="space-y-1.5">
                  {defs.map(def => {
                    const Icon = ICON_MAP[def.icon] || FileText;
                    return (
                      <div
                        key={def.type}
                        draggable={!isMobileSheet}
                        onDragStart={!isMobileSheet ? (e => {
                          e.dataTransfer.setData('nodeType', def.type);
                          e.dataTransfer.effectAllowed = 'copy';
                        }) : undefined}
                        onClick={isMobileSheet ? () => { onTapAdd?.(def.type); } : undefined}
                        className={`group flex items-start gap-2.5 p-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.06] hover:border-[#3b6fd4]/30 dark:hover:border-[#3b6fd4]/30 hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-all select-none ${
                          isMobileSheet ? 'cursor-pointer active:scale-[0.98]' : 'cursor-grab active:cursor-grabbing'
                        }`}
                      >
                        {isMobileSheet ? (
                          <div className="w-3 h-3 flex items-center justify-center shrink-0 mt-1.5">
                            <Plus className="w-3 h-3 text-[#3b6fd4]" />
                          </div>
                        ) : (
                          <GripVertical className="w-3 h-3 text-[#c8bfb2] dark:text-[#6c6a64] shrink-0 mt-1 group-hover:text-[#a09d96] dark:group-hover:text-[#a09d96] transition-colors" />
                        )}
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: def.bgColor }}
                        >
                          <Icon className="w-4 h-4" style={{ color: def.color }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#141413] dark:text-[#faf9f5]">
                            {def.label}
                          </div>
                          <div style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5 leading-snug">
                            {def.description}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {def.inputs.length > 0 && (
                              <span style={{ fontSize: 9, fontFamily: 'Inter, sans-serif' }} className="px-1.5 py-0.5 rounded bg-[#efe9de] dark:bg-[#252320] text-[#8e8b82] dark:text-[#a09d96] font-medium">
                                {def.inputs.length} in
                              </span>
                            )}
                            <span style={{ fontSize: 9, backgroundColor: def.bgColor, color: def.color, fontFamily: 'Inter, sans-serif' }} className="px-1.5 py-0.5 rounded font-medium">
                              {def.outputs.length} out
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-8">
            <div style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#6c6a64]">No nodes match</div>
            <div style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#6c6a64] font-medium mt-0.5">"{query}"</div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#1f1e1b]">
        <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] text-center">
          {isMobileSheet ? 'Tap a node to place it on canvas' : 'Drag a node onto the canvas to start'}
        </p>
      </div>
    </aside>
  );
}
