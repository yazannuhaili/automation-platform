export default {
  definition: {
    type: 'color',
    label: 'Color',
    description: 'Print a message in a chosen color',
    icon: '🎨',
    color: '#f59e0b',
    inputs: [
      {
        name: 'text',
        label: 'Message',
        type: 'text',
        placeholder: 'Enter message...',
        default: 'Colored text',
      },
      {
        name: 'color',
        label: 'Color',
        type: 'color',
        default: '#ef4444',
      },
    ],
    handles: { input: true, output: true },
  },

  execute(config, _input) {
    const text = config.text ?? 'Colored text';
    const color = config.color ?? '#ef4444';
    return {
      log: { type: 'colored', content: text, color },
      output: { text, color },
    };
  },
};
