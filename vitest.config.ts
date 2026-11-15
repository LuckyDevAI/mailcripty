import { fileURLToPath } from 'node:url';

// Keep unit tests independent of Start's server-function transport transform.
export default {
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'] },
};