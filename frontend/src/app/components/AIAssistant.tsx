import { useState, useRef, useEffect, useCallback } from 'react';
import {
  X, Send, Sparkles, Bot, User, Loader2, Lightbulb,
  AlertCircle, Trash2, ChevronRight, Rocket, CheckCircle2,
} from 'lucide-react';
import { WorkflowPreviewCard } from './WorkflowPreviewCard';
import type { TriggerType } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AIWorkflowNode {
  id: string;
  type: string;
  config: Record<string, unknown>;
}

export interface AIConnection {
  id: string;
  fromNodeId: string;
  fromPort: string;
  toNodeId: string;
  toPort: string;
}

export interface AIGeneratedWorkflow {
  name: string;
  nodes: AIWorkflowNode[];
  connections: AIConnection[];
}

export interface AIAgentConfig {
  triggerType: TriggerType;
  scheduleInterval?: number;
  scheduleUnit?: 'minutes' | 'hours' | 'days';
  eventName?: string;
  description?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  workflow?: AIGeneratedWorkflow;
  agentConfig?: AIAgentConfig;
  isLoading?: boolean;
  isError?: boolean;
  applied?: boolean;
  deployed?: boolean;
}

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyWorkflow: (workflow: AIGeneratedWorkflow) => void;
  onDeployAgent: (workflow: AIGeneratedWorkflow, agentConfig: AIAgentConfig) => void;
  hasExistingNodes: boolean;
}

// ─── Suggestions ──────────────────────────────────────────────────────────────

const SUGGESTIONS = [
  { emoji: '🔄', text: 'Create an agent that polls a REST API every 5 minutes and alerts on error' },
  { emoji: '📊', text: 'Build a workflow that transforms text to uppercase and logs it in green' },
  { emoji: '🔀', text: 'Make an automation that checks a variable and branches on its value' },
  { emoji: '💾', text: 'Set a variable called "score" to 100, double it with math, then log the result' },
  { emoji: '📡', text: 'Create an event-driven agent that fires when "data.received" is emitted' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const uid = () => `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`;

function md(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="font-mono bg-[#f5f0e8] dark:bg-[#252320] px-1 py-0.5 rounded text-[#3b6fd4] text-[11px]">$1</code>')
    .replace(/\n/g, '<br />');
}

function agentLabel(cfg: AIAgentConfig): string {
  if (cfg.triggerType === 'scheduled') {
    return `every ${cfg.scheduleInterval ?? 1} ${cfg.scheduleUnit ?? 'minutes'}`;
  }
  if (cfg.triggerType === 'event') return `on "${cfg.eventName ?? 'event'}"`;
  if (cfg.triggerType === 'webhook') return 'via webhook';
  return 'manual trigger';
}

// ─── Component ────────────────────────────────────────────────────────────────

export function AIAssistant({
  isOpen, onClose, onApplyWorkflow, onDeployAgent, hasExistingNodes,
}: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [deployingId, setDeployingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 200);
  }, [isOpen]);

  const callAI = useCallback(async (history: { role: string; content: string }[]) => {
    const res = await fetch('/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Server error' }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json() as Promise<{
      type: 'workflow' | 'question';
      message: string;
      workflow?: AIGeneratedWorkflow;
      agentConfig?: AIAgentConfig;
    }>;
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    setInputValue('');

    const userMsg: ChatMessage = { id: uid(), role: 'user', content: trimmed };
    const loadingMsg: ChatMessage = { id: uid(), role: 'assistant', content: '', isLoading: true };
    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setIsLoading(true);

    try {
      const history = [...messages, userMsg]
        .filter(m => !m.isLoading)
        .map(m => ({
          role: m.role,
          content: m.workflow
            ? `${m.content}\n\n[Generated workflow: "${m.workflow.name}", ${m.workflow.nodes.length} nodes]`
            : m.content,
        }));

      const result = await callAI(history);

      setMessages(prev => prev.map(m =>
        m.id === loadingMsg.id
          ? { id: m.id, role: 'assistant', content: result.message, workflow: result.workflow, agentConfig: result.agentConfig }
          : m
      ));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setMessages(prev => prev.map(m =>
        m.id === loadingMsg.id
          ? { id: m.id, role: 'assistant', content: msg, isError: true }
          : m
      ));
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading, callAI]);

  const handleApply = useCallback((msgId: string, workflow: AIGeneratedWorkflow) => {
    setApplyingId(msgId);
    setTimeout(() => {
      onApplyWorkflow(workflow);
      setApplyingId(null);
      setMessages(prev => prev.map(m =>
        m.id === msgId ? { ...m, applied: true, workflow: undefined, agentConfig: undefined } : m
      ));
    }, 350);
  }, [onApplyWorkflow]);

  const handleDeploy = useCallback((msgId: string, workflow: AIGeneratedWorkflow, agentConfig: AIAgentConfig) => {
    setDeployingId(msgId);
    setTimeout(() => {
      onDeployAgent(workflow, agentConfig);
      setDeployingId(null);
      setMessages(prev => prev.map(m =>
        m.id === msgId ? { ...m, deployed: true, workflow: undefined, agentConfig: undefined } : m
      ));
    }, 350);
  }, [onDeployAgent]);

  const handleRegenerate = useCallback(() => {
    const lastUser = [...messages].reverse().find(m => m.role === 'user');
    if (lastUser) sendMessage(lastUser.content + ' — please try a different approach');
  }, [messages, sendMessage]);

  const handleDiscard = useCallback((msgId: string) => {
    setMessages(prev => prev.map(m =>
      m.id === msgId ? { ...m, workflow: undefined, agentConfig: undefined } : m
    ));
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(inputValue); }
  };

  const isEmpty = messages.length === 0;

  return (
    <div
      className="fixed top-12 md:top-14 right-0 h-[calc(100dvh-3rem)] md:h-[calc(100dvh-3.5rem)] w-full sm:w-[430px] flex flex-col bg-[#faf9f5] dark:bg-[#181715] border-l border-[#e6dfd8] dark:border-white/[0.07] shadow-2xl z-40 transition-transform duration-300 ease-in-out"
      style={{ transform: isOpen ? 'translateX(0)' : 'translateX(100%)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#e6dfd8] dark:border-white/[0.07] shrink-0 bg-gradient-to-r from-[#3b6fd4]/6 to-transparent dark:from-[#3b6fd4]/10">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#3b6fd4] to-[#2d56a8] flex items-center justify-center shadow-md shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 style={{ fontSize: 14, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#141413] dark:text-[#faf9f5] leading-none">
            FlowBot AI
          </h2>
          <div className="flex items-center gap-1.5 mt-0.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#5db872] animate-pulse" />
            <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96]">
              Online · Ask anything or build automations
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              onClick={() => setMessages([])}
              title="Clear chat"
              className="p-1.5 rounded-lg text-[#a09d96] hover:text-[#c64545] hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#a09d96] dark:text-[#6c6a64] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">

        {/* Welcome */}
        {isEmpty && (
          <div className="flex flex-col items-center gap-4 pt-2">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3b6fd4] to-[#2d56a8] flex items-center justify-center shadow-xl">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#5db872] border-2 border-[#faf9f5] dark:border-[#181715] flex items-center justify-center">
                <Rocket className="w-2.5 h-2.5 text-white" />
              </div>
            </div>

            <div className="text-center">
              <h3 style={{ fontSize: 18, fontFamily: "'Cormorant Garamond', serif", fontWeight: 400, letterSpacing: '-0.01em' }} className="text-[#141413] dark:text-[#faf9f5] mb-1.5">
                Build &amp; Deploy Automations
              </h3>
              <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96] leading-relaxed max-w-[320px]">
                Describe any automation in plain language. I'll generate a complete workflow and let you deploy it as a running agent — scheduled, event-driven, or on demand.
              </p>
            </div>

            {/* Mode chips */}
            <div className="flex flex-wrap gap-1.5 justify-center">
              {[
                { label: '⚡ Generate workflows', c: '#3b6fd4', bg: '#eef3fd' },
                { label: '🚀 Deploy as agent', c: '#5db872', bg: '#ecfdf5' },
                { label: '📡 Event triggers',   c: '#e8a55a', bg: '#fdf5e6' },
                { label: '🕐 Schedules',        c: '#5db8a6', bg: '#edf8f6' },
              ].map(x => (
                <span key={x.label}
                  style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', color: x.c, backgroundColor: x.bg }}
                  className="px-2.5 py-1 rounded-full font-medium border border-current/20"
                >
                  {x.label}
                </span>
              ))}
            </div>

            {/* Suggestions */}
            <div className="w-full space-y-1.5">
              <div className="flex items-center gap-1.5 mb-1">
                <Lightbulb className="w-3.5 h-3.5 text-[#e8a55a]" />
                <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.08em' }} className="text-[#a09d96] dark:text-[#6c6a64] font-semibold uppercase">
                  Try an example
                </span>
              </div>
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s.text)}
                  className="w-full text-left px-3 py-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] hover:border-[#3b6fd4]/40 hover:bg-[#eef3fd]/50 dark:hover:bg-[#3b6fd4]/8 transition-all group flex items-start gap-2.5"
                >
                  <span className="text-base shrink-0 mt-0.5">{s.emoji}</span>
                  <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#3d3d3a] dark:text-[#a09d96] group-hover:text-[#3b6fd4] dark:group-hover:text-[#3b6fd4] leading-snug flex-1">
                    {s.text}
                  </p>
                  <ChevronRight className="w-3.5 h-3.5 text-[#c8bfb2] group-hover:text-[#3b6fd4] shrink-0 mt-0.5 transition-colors" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat messages */}
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
            {/* Avatar */}
            <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center mt-0.5 ${
              msg.role === 'user' ? 'bg-[#3b6fd4]' : 'bg-[#efe9de] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07]'
            }`}>
              {msg.role === 'user'
                ? <User className="w-3.5 h-3.5 text-white" />
                : <Bot className="w-3.5 h-3.5 text-[#3b6fd4]" />}
            </div>

            {/* Bubble */}
            <div className={`flex-1 min-w-0 ${msg.role === 'user' ? 'flex flex-col items-end' : ''}`}>
              {msg.isLoading ? (
                <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl rounded-tl-sm bg-[#efe9de] dark:bg-[#252320]">
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-[#3b6fd4] animate-bounce"
                           style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                  <span style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96]">
                    Thinking…
                  </span>
                </div>
              ) : (
                <>
                  {msg.content && (
                    <div className={`inline-block max-w-full px-3.5 py-2.5 rounded-2xl ${
                      msg.role === 'user'
                        ? 'bg-[#3b6fd4] text-white rounded-tr-sm'
                        : msg.isError
                        ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-tl-sm'
                        : 'bg-[#efe9de] dark:bg-[#252320] rounded-tl-sm'
                    }`}>
                      {/* Status pills */}
                      {msg.applied && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#5db872]" />
                          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#5db872] font-semibold">Applied to canvas</span>
                        </div>
                      )}
                      {msg.deployed && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <Rocket className="w-3.5 h-3.5 text-[#5db872]" />
                          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#5db872] font-semibold">Agent deployed &amp; activated</span>
                        </div>
                      )}
                      {msg.isError && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-[#c64545]" />
                          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#c64545] font-semibold">Error</span>
                        </div>
                      )}
                      <p
                        className={`leading-relaxed break-words ${
                          msg.role === 'user' ? 'text-white' :
                          msg.isError ? 'text-red-700 dark:text-red-300' :
                          'text-[#141413] dark:text-[#faf9f5]'
                        }`}
                        style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                        dangerouslySetInnerHTML={{ __html: md(msg.content) }}
                      />
                    </div>
                  )}

                  {/* Workflow preview + action buttons */}
                  {msg.workflow && (
                    <div className="w-full mt-2.5 space-y-2">
                      <WorkflowPreviewCard
                        workflowName={msg.workflow.name}
                        nodes={msg.workflow.nodes}
                        connections={msg.workflow.connections}
                        onApply={() => handleApply(msg.id, msg.workflow!)}
                        onRegenerate={() => handleRegenerate()}
                        onDiscard={() => handleDiscard(msg.id)}
                        isApplying={applyingId === msg.id}
                      />

                      {/* Deploy as Agent button */}
                      {msg.agentConfig && (
                        <button
                          onClick={() => handleDeploy(msg.id, msg.workflow!, msg.agentConfig!)}
                          disabled={deployingId === msg.id}
                          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#5db872] to-[#4aa35e] hover:from-[#4aa35e] hover:to-[#3d8f52] disabled:opacity-70 text-white font-semibold transition-all shadow-sm"
                          style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                        >
                          {deployingId === msg.id ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Deploying…</>
                          ) : (
                            <>
                              <Rocket className="w-4 h-4" />
                              Deploy as Agent
                              <span
                                className="ml-1 px-2 py-0.5 rounded-full bg-white/20 text-white"
                                style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }}
                              >
                                {agentLabel(msg.agentConfig)}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Canvas warning */}
      {hasExistingNodes && isEmpty && (
        <div className="mx-4 mb-2 px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
          <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-amber-700 dark:text-amber-400 leading-snug">
            Applying a generated workflow will replace what's on the canvas.
          </p>
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-[#e6dfd8] dark:border-white/[0.07] shrink-0">
        <div className="flex items-end gap-2 bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] rounded-xl px-3 pt-2.5 pb-2 focus-within:border-[#3b6fd4] dark:focus-within:border-[#3b6fd4] focus-within:ring-2 focus-within:ring-[#3b6fd4]/10 transition-all">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your automation or ask anything…"
            disabled={isLoading}
            className="flex-1 bg-transparent resize-none outline-none text-[#141413] dark:text-[#faf9f5] placeholder-[#a09d96] dark:placeholder-[#6c6a64] min-h-[36px] max-h-32 leading-snug disabled:opacity-50"
            style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
            rows={1}
            onInput={e => {
              const el = e.currentTarget;
              el.style.height = 'auto';
              el.style.height = Math.min(el.scrollHeight, 128) + 'px';
            }}
          />
          <button
            onClick={() => sendMessage(inputValue)}
            disabled={!inputValue.trim() || isLoading}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] disabled:bg-[#e6dfd8] dark:disabled:bg-[#1f1e1b] disabled:cursor-not-allowed text-white disabled:text-[#a09d96] transition-colors shrink-0 mb-0.5"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </div>
        <p style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#c8bfb2] dark:text-[#6c6a64] mt-1.5 text-center">
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}