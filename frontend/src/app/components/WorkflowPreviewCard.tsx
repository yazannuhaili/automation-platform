import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap, ChevronRight,
  Sparkles, CheckCircle2, RefreshCw, X,
} from 'lucide-react';
import { NODE_DEFINITIONS } from '../constants';
import type { AIWorkflowNode, AIConnection } from './AIAssistant';

const ICON_MAP: Record<string, React.ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
};

interface WorkflowPreviewCardProps {
  workflowName: string;
  nodes: AIWorkflowNode[];
  connections: AIConnection[];
  onApply: () => void;
  onRegenerate: () => void;
  onDiscard: () => void;
  isApplying?: boolean;
}

function getNodeSummary(node: AIWorkflowNode): string {
  const c = node.config;
  switch (node.type) {
    case 'log':         return c.text ? `"${c.text.slice(0, 20)}${c.text.length > 20 ? '…' : ''}"` : '';
    case 'color':       return c.text ? `"${c.text.slice(0, 16)}…" ${c.color || ''}` : '';
    case 'wait':        return c.duration ? `${c.duration}${c.timeUnit || 's'}` : '';
    case 'set-variable':return c.varName ? `${c.varName} = "${c.varValue || ''}"` : '';
    case 'get-variable':return c.varName ? `$${c.varName}` : '';
    case 'condition':   return c.operator ? `${c.leftValue || '?'} ${c.operator} ${c.rightValue || '?'}` : '';
    case 'transform':   return c.operation || '';
    case 'api-request': return c.url ? `${c.method || 'GET'} ${c.url.replace(/^https?:\/\//, '').split('/')[0]}` : '';
    case 'math':        return c.mathOperation ? `${c.mathOperation} ${c.operand ?? ''}` : '';
    case 'merge':       return c.separator ? `sep: "${c.separator}"` : '';
    case 'debug':       return c.label || '';
    case 'alert':       return c.message ? `"${c.message.slice(0, 20)}${c.message.length > 20 ? '…' : ''}"` : '';
    default:            return '';
  }
}

function buildFlowLevels(nodes: AIWorkflowNode[], connections: AIConnection[]): AIWorkflowNode[][] {
  const adj: Record<string, string[]> = {};
  const inDeg: Record<string, number> = {};
  nodes.forEach(n => { adj[n.id] = []; inDeg[n.id] = 0; });
  connections.forEach(c => {
    if (adj[c.fromNodeId]) {
      adj[c.fromNodeId].push(c.toNodeId);
      inDeg[c.toNodeId] = (inDeg[c.toNodeId] ?? 0) + 1;
    }
  });

  const levels: Record<string, number> = {};
  const queue = nodes.filter(n => inDeg[n.id] === 0).map(n => ({ id: n.id, level: 0 }));
  if (!queue.length && nodes.length > 0) {
    nodes.slice(0, 1).forEach(n => queue.push({ id: n.id, level: 0 }));
  }

  while (queue.length) {
    const { id, level } = queue.shift()!;
    if (levels[id] === undefined || level > levels[id]) levels[id] = level;
    (adj[id] || []).forEach(next => queue.push({ id: next, level: level + 1 }));
  }

  nodes.forEach(n => { if (levels[n.id] === undefined) levels[n.id] = 0; });

  const byLevel: Record<number, AIWorkflowNode[]> = {};
  nodes.forEach(n => {
    const lv = levels[n.id] ?? 0;
    if (!byLevel[lv]) byLevel[lv] = [];
    byLevel[lv].push(n);
  });

  return Object.keys(byLevel)
    .map(k => parseInt(k))
    .sort((a, b) => a - b)
    .map(k => byLevel[k]);
}

export function WorkflowPreviewCard({
  workflowName, nodes, connections, onApply, onRegenerate, onDiscard, isApplying,
}: WorkflowPreviewCardProps) {
  const levels = buildFlowLevels(nodes, connections);

  return (
    <div className="rounded-xl border border-[#3b6fd4]/20 dark:border-[#3b6fd4]/20 bg-[#faf9f5] dark:bg-[#252320] shadow-lg overflow-hidden mt-1">
      {/* Header */}
      <div className="bg-[#3b6fd4] px-4 py-3 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-white/90 shrink-0" />
        <div className="min-w-0">
          <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.08em' }} className="text-white/80 font-medium uppercase leading-none mb-0.5">
            Generated Workflow
          </p>
          <p style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }} className="text-white font-semibold truncate">{workflowName}</p>
        </div>
        <button
          onClick={onDiscard}
          className="ml-auto p-1 rounded-md text-white/60 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          title="Discard"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Node Flow Preview */}
      <div className="p-3 overflow-x-auto">
        <div className="flex items-start gap-1 min-w-max">
          {levels.map((levelNodes, li) => (
            <div key={li} className="flex items-center gap-1">
              {/* Column of nodes at this level */}
              <div className="flex flex-col gap-1.5">
                {levelNodes.map((node) => {
                  const def = NODE_DEFINITIONS.find(d => d.type === node.type);
                  if (!def) return null;
                  const Icon = ICON_MAP[def.icon] || FileText;
                  const summary = getNodeSummary(node);

                  return (
                    <div
                      key={node.id}
                      className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#1f1e1b] min-w-max"
                    >
                      <div
                        className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
                        style={{ backgroundColor: def.bgColor }}
                      >
                        <Icon style={{ color: def.color }} className="w-3 h-3" />
                      </div>
                      <div>
                        <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#141413] dark:text-[#faf9f5] leading-none">
                          {def.label}
                        </p>
                        {summary && (
                          <p style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5 leading-none">
                            {summary}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Arrow between levels */}
              {li < levels.length - 1 && (
                <ChevronRight className="w-4 h-4 text-[#3b6fd4]/50 dark:text-[#3b6fd4]/40 shrink-0 mx-0.5" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="px-3 pb-2 flex items-center gap-3">
        <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96]">
          {nodes.length} node{nodes.length !== 1 ? 's' : ''} · {connections.length} connection{connections.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Actions */}
      <div className="px-3 pb-3 flex items-center gap-2">
        <button
          onClick={onApply}
          disabled={isApplying}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] disabled:bg-[#e6dfd8] disabled:text-[#a09d96] text-white font-semibold transition-colors shadow-sm"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {isApplying ? 'Applying…' : 'Apply to Canvas'}
        </button>
        <button
          onClick={onRegenerate}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#1f1e1b] transition-colors"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
          title="Regenerate"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Regenerate
        </button>
      </div>
    </div>
  );
}