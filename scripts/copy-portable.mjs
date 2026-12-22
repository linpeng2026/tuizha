// 构建后把绿色版（免安装版）复制到 release/推闸吧-便携版/ 并打成 zip 压缩包
// 注意：Tauri v2 的 exe 运行时需要同目录的 WebView2Loader.dll，所以便携版是「一个文件夹 + zip」而不是单个 exe
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const rel = path.join(root, 'src-tauri', 'target', 'release');
let bin = null;
for (const c of ['推闸吧.exe', 'tuizha.exe']) {
  const p = path.join(rel, c);
  if (fs.existsSync(p)) { bin = p; break; }
}
if (!bin) {
  console.error('[copy-portable] 没找到编译产物（src-tauri/target/release），请先运行 npm run build');
  process.exit(1);
}
const dll = path.join(rel, 'WebView2Loader.dll');
if (!fs.existsSync(dll)) {
  console.error('[copy-portable] 没找到 WebView2Loader.dll，请先运行 npm run build');
  process.exit(1);
}
const outDir = path.join(root, 'release', '推闸吧-便携版');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
const outExe = path.join(outDir, '推闸吧.exe');
fs.copyFileSync(bin, outExe);
fs.copyFileSync(dll, path.join(outDir, 'WebView2Loader.dll'));
console.log('[copy-portable] ' + path.relative(root, outExe) + ' (' + (fs.statSync(outExe).size / 1048576).toFixed(2) + ' MB) + WebView2Loader.dll');

// 打成 zip，方便整包分发
const zip = path.join(root, 'release', '推闸吧-' + pkg.version + '-便携版-win64.zip');
try {
  fs.rmSync(zip, { force: true });
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-Command',
      "Compress-Archive -Path '" + outDir + "\\*' -DestinationPath '" + zip + "' -Force"], { stdio: 'ignore' });
  } else {
    execFileSync('zip', ['-r', '-q', zip, '.'], { cwd: outDir, stdio: 'ignore' });
  }
  if (fs.existsSync(zip)) console.log('[copy-portable] ' + path.relative(root, zip) + ' (' + (fs.statSync(zip).size / 1048576).toFixed(2) + ' MB)');
} catch (e) {
  console.log('[copy-portable] zip 打包跳过：' + e.message);
}
