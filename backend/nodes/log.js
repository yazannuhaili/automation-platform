export default {
  definition: {
    type: 'log',
    label: 'Log',
    description: 'Print a message to the output',
    icon: '📝',
    color: '#6366f1',
    inputs: [
      {
        name: 'text',
        label: 'Message',
        type: 'text',
        placeholder: 'Enter message...',
        default: 'Hello, world!',
      },
    ],
    handles: { input: true, output: true },
  },

  execute(config, _input) {
    const text = config.text ?? 'Hello, world!';
    return {
      log: { type: 'text', content: text },
      output: { text },
    };
  },
};
