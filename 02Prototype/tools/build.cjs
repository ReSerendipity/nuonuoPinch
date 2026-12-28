/* 捏捏糯糯 · 同步待部署工程并打包 zip
 * 用法：node tools/build.cjs
 * 产物：
 *   03DeployBuild/              可直接部署/校验的根目录（index.html + css/ + js/）
 *   04ReleaseAssets/nuonuoPinch.zip 上传用压缩包（根目录直接见 index.html，条目名全 ASCII）
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PROJECT = path.resolve(ROOT, '..');
const OUT_DIR = path.join(PROJECT, '03DeployBuild');
const ZIP_PATH = path.join(PROJECT, '04ReleaseAssets', 'nuonuoPinch.zip');

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const s = path.join(src, name);
    const d = path.join(dst, name);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

rmrf(OUT_DIR);
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(OUT_DIR, 'index.html'));
copyDir(path.join(ROOT, 'css'), path.join(OUT_DIR, 'css'));
copyDir(path.join(ROOT, 'js'), path.join(OUT_DIR, 'js'));
fs.mkdirSync(path.dirname(ZIP_PATH), { recursive: true });
rmrf(ZIP_PATH);

const entries = ['index.html'];
for (const d of ['css', 'js']) {
  if (fs.existsSync(path.join(OUT_DIR, d))) entries.push(d);
}
const r = spawnSync('tar.exe', ['-a', '-c', '-f', ZIP_PATH, '-C', OUT_DIR, ...entries], { encoding: 'utf8' });
if (r.status !== 0) {
  console.error('ZIP_FAIL', r.stdout, r.stderr);
  process.exit(1);
}
// 统计产物
function walk(dir) {
  let size = 0, count = 0;
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    const st = fs.statSync(p);
    if (st.isDirectory()) { const sub = walk(p); size += sub.size; count += sub.count; }
    else { size += st.size; count += 1; }
  }
  return { size, count };
}
const dirStat = walk(OUT_DIR);
const zipSize = fs.statSync(ZIP_PATH).size;
console.log('BUILD_OK dir=' + OUT_DIR);
console.log('  files=' + dirStat.count + ' dirBytes=' + dirStat.size);
console.log('  zip=' + ZIP_PATH + ' zipBytes=' + zipSize);
console.log('  entries=' + entries.join(','));