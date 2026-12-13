import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Inlines the tiny critical index stylesheet directly into index.html to eliminate render-blocking CSS. */
function inlineMainCss(): Plugin {
  return {
    name: 'inline-main-css',
    enforce: 'post',
    apply: 'build',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') return;
      let html = htmlAsset.source;
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (asset.type !== 'asset' || !/^assets\/index-[^/]+\.css$/.test(fileName)) continue;
        const css = typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source).toString('utf8');
        const linkRe = new RegExp(`<link[^>]*href="/${fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`, 'i');
        if (linkRe.test(html)) {
          html = html.replace(linkRe, `<style>${css}</style>`);
          delete bundle[fileName];
        }
      }
      htmlAsset.source = html;
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), inlineMainCss()],
});
