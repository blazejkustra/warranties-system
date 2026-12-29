import { transformAsync } from '@babel/core';
import { defineConfig } from 'vitest/config';

const babelJsx = {
  name: 'babel-jsx',
  enforce: 'pre',
  async transform(code, id) {
    if (!/\/src\/.*\.js$/.test(id) || id.includes('node_modules')) return null;
    const result = await transformAsync(code, {
      filename: id,
      configFile: false,
      babelrc: false,
      presets: ['@babel/preset-react'],
      sourceMaps: true,
    });
    return { code: result.code, map: result.map };
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'convex',
          environment: 'edge-runtime',
          server: { deps: { inline: ['convex-test'] } },
          include: ['convex/**/*.test.ts'],
        },
      },
      {
        plugins: [babelJsx],
        test: {
          name: 'app',
          environment: 'jsdom',
          globals: true,
          include: ['src/tests/**/*.test.js'],
        },
      },
    ],
  },
});
