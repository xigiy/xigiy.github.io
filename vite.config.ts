import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// 站内原有的静态子站 / 资源目录，构建后原样搬运到 dist，保证外链不失效。
const STATIC_DIRS = [
  '3d',
  'app',
  'brainthinking',
  'ch_01_ep1',
  'duskaibox',
  'fanxing',
  'linkdislink',
  'md',
  'shrinereport.xyz',
  'zalith-keyboard-workshop'
];
const STATIC_FILES = ['favicon.ico', 'DISCLAIMER.md', 'LICENSE', '404.html'];

function copyStatic(): Plugin {
  return {
    name: 'copy-static-subsites',
    apply: 'build',
    closeBundle() {
      const root = process.cwd();
      const out = path.resolve(root, 'dist');
      for (const dir of STATIC_DIRS) {
        const src = path.resolve(root, dir);
        if (fs.existsSync(src)) fs.cpSync(src, path.join(out, dir), { recursive: true });
      }
      for (const file of STATIC_FILES) {
        const src = path.resolve(root, file);
        if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, file));
      }
      // GitHub Pages 需要 .nojekyll 避免下划线目录被忽略
      fs.writeFileSync(path.join(out, '.nojekyll'), '');
    }
  };
}

export default defineConfig({
  base: '/',
  plugins: [copyStatic()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020'
  }
});
