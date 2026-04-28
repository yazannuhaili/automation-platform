import type { NodeTypeDefinition } from './types';

export const NODE_WIDTH = 224;

// Card structure:
//  accent bar: 4px (h-1)
//  header: 44px (h-11)
//  ports padding-top: 8px (pt-2)
//  row center offset: 18px (half of h-9=36px)
//  PORT_Y_BASE = 4 + 44 + 8 + 18 = 74

export const PORT_Y_BASE = 74;
export const PORT_ROW_HEIGHT = 36;

export const getInputPortY = (index: number): number =>
  PORT_Y_BASE + index * PORT_ROW_HEIGHT;

export const getOutputPortY = (index: number = 0): number =>
  PORT_Y_BASE + index * PORT_ROW_HEIGHT;

export const CANVAS_W = 3000;
export const CANVAS_H = 2000;

export const NODE_DEFINITIONS: NodeTypeDefinition[] = [
  // ─── Trigger ──────────────────────────────────────
  {
    type: 'trigger',
    label: 'Trigger',
    description: 'Defines how and when this workflow starts',
    color: '#3b6fd4',
    bgColor: '#eef3fd',
    icon: 'Zap',
    category: 'Trigger',
    inputs: [],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },

  // ─── Output ───────────────────────────────────────
  {
    type: 'log',
    label: 'Log',
    description: 'Print a text message to the output',
    color: '#6366f1',
    bgColor: '#eef2ff',
    icon: 'FileText',
    category: 'Output',
    inputs: [{ id: 'text', label: 'Text', type: 'text' }],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },
  {
    type: 'color',
    label: 'Color Print',
    description: 'Print text in a selected color',
    color: '#f59e0b',
    bgColor: '#fffbeb',
    icon: 'Palette',
    category: 'Output',
    inputs: [
      { id: 'text', label: 'Text', type: 'text' },
      { id: 'color', label: 'Color', type: 'color' },
    ],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },
  {
    type: 'debug',
    label: 'Debug',
    description: 'Inspect values and log debug info',
    color: '#64748b',
    bgColor: '#f1f5f9',
    icon: 'Bug',
    category: 'Output',
    inputs: [{ id: 'input', label: 'Input', type: 'any' }],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },
  {
    type: 'alert',
    label: 'Alert',
    description: 'Send a notification with status styling',
    color: '#f43f5e',
    bgColor: '#fff1f2',
    icon: 'Bell',
    category: 'Output',
    inputs: [{ id: 'input', label: 'Input', type: 'any' }],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },

  // ─── Control ──────────────────────────────────────
  {
    type: 'wait',
    label: 'Wait / Delay',
    description: 'Pause execution for a set duration',
    color: '#8b5cf6',
    bgColor: '#f5f3ff',
    icon: 'Clock',
    category: 'Control',
    inputs: [{ id: 'input', label: 'Input', type: 'any' }],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },
  {
    type: 'condition',
    label: 'Condition / If',
    description: 'Branch execution based on a condition',
    color: '#f97316',
    bgColor: '#fff7ed',
    icon: 'GitBranch',
    category: 'Control',
    inputs: [{ id: 'input', label: 'Input', type: 'any' }],
    outputs: [
      { id: 'true', label: 'True', type: 'any' },
      { id: 'false', label: 'False', type: 'any' },
    ],
  },

  // ─── Data ─────────────────────────────────────────
  {
    type: 'set-variable',
    label: 'Set Variable',
    description: 'Store a value in a named variable',
    color: '#0ea5e9',
    bgColor: '#f0f9ff',
    icon: 'Database',
    category: 'Data',
    inputs: [{ id: 'value', label: 'Value', type: 'any' }],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },
  {
    type: 'get-variable',
    label: 'Get Variable',
    description: 'Read a value from a named variable',
    color: '#06b6d4',
    bgColor: '#ecfeff',
    icon: 'BookOpen',
    category: 'Data',
    inputs: [{ id: 'input', label: 'Input', type: 'any' }],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },
  {
    type: 'math',
    label: 'Math',
    description: 'Perform arithmetic operations on values',
    color: '#ef4444',
    bgColor: '#fef2f2',
    icon: 'Calculator',
    category: 'Data',
    inputs: [{ id: 'input', label: 'Input', type: 'number' }],
    outputs: [{ id: 'output', label: 'Output', type: 'number' }],
  },
  {
    type: 'merge',
    label: 'Merge / Concat',
    description: 'Combine multiple inputs into one output',
    color: '#a855f7',
    bgColor: '#faf5ff',
    icon: 'GitMerge',
    category: 'Data',
    inputs: [
      { id: 'input1', label: 'Input A', type: 'any' },
      { id: 'input2', label: 'Input B', type: 'any' },
    ],
    outputs: [{ id: 'output', label: 'Output', type: 'any' }],
  },

  // ─── Text ─────────────────────────────────────────
  {
    type: 'transform',
    label: 'Transform Text',
    description: 'Process and transform text values',
    color: '#10b981',
    bgColor: '#ecfdf5',
    icon: 'Wand2',
    category: 'Text',
    inputs: [{ id: 'text', label: 'Text', type: 'text' }],
    outputs: [{ id: 'output', label: 'Output', type: 'text' }],
  },

  // ─── Integration ──────────────────────────────────
  {
    type: 'api-request',
    label: 'API Request',
    description: 'Make HTTP requests to external services',
    color: '#3b82f6',
    bgColor: '#eff6ff',
    icon: 'Globe',
    category: 'Integration',
    inputs: [{ id: 'input', label: 'Input', type: 'any' }],
    outputs: [
      { id: 'response', label: 'Response', type: 'any' },
      { id: 'error', label: 'Error', type: 'any' },
    ],
  },
];