import { useState } from 'react';
import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell,
  Search, Layers, ChevronDown, GripVertical,
} from 'lucide-react';
import { NODE_DEFINITIONS } from '../constants';

const ICON_MAP: Record<string, React.ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell,
};

const CATEGORY_COLORS: Record<string, string> = {
  Output: '#6366f1',
  Control: '#f97316',
  Data: '#0ea5e9',
  Text: '#10b981',
  Integration: '#3b82f6',
};

export function NodeSidebar() {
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

  return (
    <aside className="flex flex-col bg-white border-r border-gray-200 shrink-0 overflow-hidden" style={{ width: 248 }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <span style={{ fontSize: 11 }} className="font-semibold text-slate-500 uppercase tracking-widest">
            Node Library
          </span>
          <span
            style={{ fontSize: 10 }}
            className="ml-auto px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-500 font-semibold"
          >
            {NODE_DEFINITIONS.length}
          </span>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search nodes…"
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-700 placeholder:text-gray-400 outline-none focus:border-indigo-300 focus:bg-white transition-colors"
            style={{ fontSize: 12 }}
          />
        </div>
      </div>

      {/* Node list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {categories.map(cat => {
          const defs = filtered.filter(d => d.category === cat);
          if (defs.length === 0) return null;
          const isCollapsed = collapsed[cat];
          const catColor = CATEGORY_COLORS[cat] || '#94a3b8';
          return (
            <div key={cat}>
              <button
                className="flex items-center gap-1.5 mb-2 px-1 w-full"
                onClick={() => toggleCategory(cat)}
              >
                <ChevronDown
                  className="w-3 h-3 text-gray-400 transition-transform duration-150"
                  style={{ transform: isCollapsed ? 'rotate(-90deg)' : undefined }}
                />
                <span style={{ fontSize: 11, color: catColor }} className="font-semibold uppercase tracking-wider">
                  {cat}
                </span>
                <span style={{ fontSize: 10 }} className="ml-auto text-gray-300 font-medium">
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
                        draggable
                        onDragStart={e => {
                          e.dataTransfer.setData('nodeType', def.type);
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        className="group flex items-start gap-2.5 p-2.5 rounded-xl border border-gray-100 hover:border-gray-200 hover:bg-gray-50 cursor-grab active:cursor-grabbing transition-all select-none"
                      >
                        <GripVertical className="w-3 h-3 text-gray-300 shrink-0 mt-0.5 group-hover:text-gray-400 transition-colors" />
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: def.bgColor }}
                        >
                          <Icon className="w-4 h-4" style={{ color: def.color }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div style={{ fontSize: 12 }} className="font-semibold text-gray-800">{def.label}</div>
                          <div style={{ fontSize: 11 }} className="text-gray-400 mt-0.5 leading-snug">{def.description}</div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            <span style={{ fontSize: 9 }} className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-400 font-medium">
                              {def.inputs.length} in
                            </span>
                            <span style={{ fontSize: 9, backgroundColor: def.bgColor, color: def.color }} className="px-1.5 py-0.5 rounded font-medium">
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
            <div style={{ fontSize: 12 }} className="text-gray-400">No nodes match</div>
            <div style={{ fontSize: 12 }} className="text-gray-400 font-medium mt-0.5">"{query}"</div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
        <p style={{ fontSize: 11 }} className="text-gray-400 text-center">Drag a node onto the canvas</p>
      </div>
    </aside>
  );
}
