// IMPORTANT: api.cache(true) cannot be combined with api.env() in some @babel/core versions.
// Use process.env directly to detect jest.
module.exports = {
  presets: process.env.JEST_WORKER_ID
    ? [
        ['@babel/preset-env', { targets: { node: 'current' } }],
        ['@babel/preset-typescript'],
      ]
    : ['babel-preset-expo'],
};
