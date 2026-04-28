import type { WorkflowNode, Connection, SavedWorkflow, LogLevel } from '../app/types';

// ─── Wire types (backend uses 'connections' matching the UI model exactly) ────

export interface BackendWorkflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  connections: Connection[];
  createdAt: string;
  updatedAt: string;
}

export interface NodeExecutionResult {
  level: LogLevel;
  message: string;
  output: Record<string, string>;
}

export interface RunResult {
  success: boolean;
  duration: number;
  executionOrder: string[];
  nodeResults: Record<string, NodeExecutionResult>;
}

// ─── AI assistant types ──────────────────────────────────────────────────────

export type ChatMode = 'chat' | 'build' | 'edit' | 'debug' | 'trigger';

export interface TriggerSpec {
  type: 'manual' | 'schedule' | 'webhook' | 'event' | 'form' | 'database' | 'file-upload';
  config?: Record<string, string>;
}

export interface AssistantResponse {
  mode: ChatMode;
  reply: string;
  workflow?: { nodes: WorkflowNode[]; connections: Connection[] } | null;
  trigger?: TriggerSpec | null;
  suggestions?: string[];
}

export interface AssistantContext {
  workflow?: { nodes: WorkflowNode[]; connections: Connection[] };
  workflowName?: string;
}

// ─── HTTP helpers ─────────────────────────────────────────────────────────────

async function req<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ─── API surface ──────────────────────────────────────────────────────────────

export const api = {
  // Workflow CRUD
  listWorkflows: (): Promise<BackendWorkflow[]> =>
    req('/workflows'),

  getWorkflow: (id: string): Promise<BackendWorkflow> =>
    req(`/workflows/${id}`),

  createWorkflow: (data: { name: string; nodes: WorkflowNode[]; connections: Connection[] }): Promise<BackendWorkflow> =>
    req('/workflows', { method: 'POST', body: JSON.stringify(data) }),

  updateWorkflow: (id: string, data: { name: string; nodes: WorkflowNode[]; connections: Connection[] }): Promise<BackendWorkflow> =>
    req(`/workflows/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteWorkflow: (id: string): Promise<{ success: boolean }> =>
    req(`/workflows/${id}`, { method: 'DELETE' }),

  // Execution
  runWorkflow: (id: string): Promise<RunResult> =>
    req(`/workflows/${id}/run`, { method: 'POST' }),

  // AI assistant
  chat: (message: string, context: AssistantContext = {}): Promise<AssistantResponse> =>
    req('/ai/chat', { method: 'POST', body: JSON.stringify({ message, context }) }),
};

// ─── Convert BackendWorkflow → SavedWorkflow (UI model) ───────────────────────

export function toSavedWorkflow(bw: BackendWorkflow): SavedWorkflow {
  return {
    id: bw.id,
    name: bw.name,
    nodes: bw.nodes.map(n => ({ ...n, status: 'idle' as const })),
    connections: bw.connections,
    createdAt: bw.createdAt,
    updatedAt: bw.updatedAt,
  };
}
