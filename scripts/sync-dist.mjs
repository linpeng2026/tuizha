// 把根目录的 index.html 同步到 dist/，供 Tauri 内嵌进可执行文件
// 根目录 index.html 仍是唯一源码：网页版双击它即可运行，桌面版打包前跑本脚本同步一份
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'index.html');
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });
const content = fs.readFileSync(src);
fs.writeFileSync(path.join(distDir, 'index.html'), content);
console.log('[sync-dist] dist/index.html <- index.html (' + (content.length / 1024).toFixed(1) + ' KB)');
