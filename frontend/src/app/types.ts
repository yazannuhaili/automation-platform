export type NodeType =
  | 'log' | 'color'
  | 'wait' | 'set-variable' | 'get-variable' | 'condition'
  | 'transform' | 'api-request' | 'math' | 'merge'
  | 'debug' | 'alert' | 'trigger';

export type ExecutionStatus = 'idle' | 'pending' | 'running' | 'success' | 'error';
export type LogLevel = 'info' | 'success' | 'error' | 'warning' | 'system';
export type TriggerType = 'manual' | 'scheduled' | 'webhook' | 'event';
export type WorkflowStatus = 'draft' | 'active' | 'paused';

export interface NodePosition {
  x: number;
  y: number;
}

export interface NodeConfig {
  // Log / Color Print
  text?: string;
  color?: string;
  // Wait / Delay
  duration?: number;
  timeUnit?: 'ms' | 's' | 'm' | 'h';
  // Set Variable / Get Variable
  varName?: string;
  varValue?: string;
  // Condition / If
  leftValue?: string;
  operator?: string;
  rightValue?: string;
  // Transform Text
  operation?: string;
  searchValue?: string;
  replaceValue?: string;
  appendValue?: string;
  prependValue?: string;
  // API Request
  method?: string;
  url?: string;
  headers?: string;
  body?: string;
  // Math
  mathOperation?: string;
  operand?: number;
  // Merge / Concat
  separator?: string;
  // Debug / Console
  label?: string;
  // Alert / Notification
  message?: string;
  alertType?: 'info' | 'success' | 'warning' | 'error';
  // Trigger node
  triggerType?: TriggerType;
  scheduleInterval?: number;
  scheduleUnit?: 'minutes' | 'hours' | 'days';
  webhookPath?: string;
  eventName?: string;
  payload?: string;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  position: NodePosition;
  config: NodeConfig;
  status: ExecutionStatus;
}

export interface Connection {
  id: string;
  fromNodeId: string;
  fromPort: string;
  toNodeId: string;
  toPort: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  level: LogLevel;
  message: string;
  nodeId?: string;
  nodeName?: string;
}

export interface SavedWorkflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  connections: Connection[];
  triggerType?: TriggerType;
  workflowStatus?: WorkflowStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PortDefinition {
  id: string;
  label: string;
  type: 'text' | 'color' | 'any' | 'number' | 'boolean';
}

export interface NodeTypeDefinition {
  type: NodeType;
  label: string;
  description: string;
  color: string;
  bgColor: string;
  icon: string;
  category: string;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
}

export interface DraggingState {
  nodeId: string;
  offsetX: number;
  offsetY: number;
}

export interface ConnectingState {
  fromNodeId: string;
  fromPort: string;
  fromX: number;
  fromY: number;
  mouseX: number;
  mouseY: number;
}