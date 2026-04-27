import logNode from './log.js';
import colorNode from './color.js';

const registry = new Map([
  ['log', logNode],
  ['color', colorNode],
]);

export function getNodeDefinitions() {
  return [...registry.values()].map(n => n.definition);
}

export function getExecutor(type) {
  return registry.get(type)?.execute;
}

// To add new node types: import and add to the Map above.
