import { defineConfig } from 'vite';

// Vite rebases HTML and CSS URLs. Babylon also receives public asset URLs as
// strings, including model directories, audio tracks and CSS cursor values.
export default defineConfig({
  plugins: [{
    name: 'game-public-urls',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      base = config.base;
    },
    transform(source, id) {
      if (base === '/' || !id.includes('/src/') || !id.endsWith('.ts')) return;
      return source.replace(/(["'`(])\/(?=assets\/|(?:life-meter-frame(?:-200)?|hunger-vignette|burn-vignette)\.svg)/g,
        (_, delimiter) => delimiter + base);
    },
  }],
});

let base = '/';
