// Bien dich va chay vi du, ghi output trong code/chapter-*/out/<ten>.txt.
// Dung: BOOK_DIR=<sach> node engine/verify-rust.js [--no-run | --no-write] [--require-gpu] [chapter-NN ...]
// verify: allow-fail -> vi du co y ket thuc bang Rust panic (kiem tra ca exit va stderr).
// verify: skip-run   -> chi bien dich, vi du can phan cung dac biet.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CODE = path.join(path.resolve(process.env.BOOK_DIR || path.join(__dirname, '..', '..')), 'code');
const args = process.argv.slice(2);
const flags = ['--no-run', '--no-write', '--require-gpu'];
const RUN = !args.includes('--no-run');
const WRITE = !args.includes('--no-write');
const REQUIRE_GPU = args.includes('--require-gpu') || /^(true|1)$/i.test(process.env.CI || '');
const only = args.filter((a) => !a.startsWith('--'));
const env = { ...process.env, RUSTFLAGS: (process.env.RUSTFLAGS || '') + ' -D warnings', CARGO_TERM_COLOR: 'never' };

const available = fs.readdirSync(CODE).filter((d) => /^chapter-\d+$/.test(d)).sort();
const unknown = args.filter((a) => !available.includes(a) && !flags.includes(a));
if (unknown.length) {
  console.error('Tham so hoac chuong khong hop le: ' + unknown.join(', '));
  process.exit(2);
}
const chapters = available.filter((d) => !only.length || only.includes(d));
const pkgArgs = chapters.flatMap((c) => ['-p', c]);
console.log(`cargo build ${chapters.length} chuong...`);
const b = spawnSync('cargo', ['build', '--locked', '--release', '--bins', ...pkgArgs], { cwd: CODE, env, stdio: 'inherit' });
if (b.status !== 0) { console.error('Bien dich that bai.', b.error?.message || ''); process.exit(1); }

const gpuSkipped = (stdout) => /^Khong (co GPU\/adapter|tim thay adapter nao)/m.test(stdout || '');
const run = (ch, name, extra = []) => spawnSync('cargo', [
  'run', '-q', '--locked', '--release', '-p', ch, '--bin', name, ...(extra.length ? ['--', ...extra] : []),
], { cwd: CODE, env: { ...env, RUST_BACKTRACE: '0' }, encoding: 'utf8', timeout: 120000 });
const seen = new Set();
let failed = 0, passed = 0, skipped = 0, buildOnly = 0, n = 0;
for (const ch of chapters) {
  const binDir = path.join(CODE, ch, 'src', 'bin');
  if (!fs.existsSync(binDir)) continue;
  for (const f of fs.readdirSync(binDir).filter((x) => x.endsWith('.rs')).sort()) {
    const name = f.replace(/\.rs$/, '');
    const label = `${ch}/${name}`;
    n++;
    if (seen.has(name)) { console.error(`FAIL ${label}: trung ten binary`); failed++; continue; }
    seen.add(name);
    const src = fs.readFileSync(path.join(binDir, f), 'utf8');
    if (!RUN || /verify:\s*skip-run/.test(src)) { buildOnly++; console.log(`BUILD ${label}`); continue; }
    const expectPanic = /verify:\s*allow-fail/.test(src);
    const r = run(ch, name);
    const matched = !r.error && !r.signal && (expectPanic
      ? typeof r.status === 'number' && r.status !== 0 && /panicked at/i.test(r.stderr || '')
      : r.status === 0);
    if (!matched) {
      failed++;
      console.error(`FAIL ${label} (expected panic: ${expectPanic}; exit ${r.status})\n${r.error?.message || ''}\n${r.stdout || ''}\n${r.stderr || ''}`);
      continue;
    }
    if (gpuSkipped(r.stdout)) {
      if (REQUIRE_GPU) { failed++; console.error(`FAIL ${label}: khong co adapter GPU`); }
      else { skipped++; console.log(`SKIP ${label}: khong co adapter GPU`); }
      continue; // Khong ghi de output tham chieu bang thong bao bo qua.
    }
    if (name === 'gpu_matmul') {
      const edge = run(ch, name, ['17']);
      if (edge.status !== 0 || edge.error || edge.signal || gpuSkipped(edge.stdout)) {
        failed++;
        console.error(`FAIL ${label} (17 × 17)\n${edge.error?.message || ''}\n${edge.stdout || ''}\n${edge.stderr || ''}`);
        continue;
      }
      console.log(`ok   ${label} (17 × 17, kiem tra bien)`);
    }
    if (WRITE) {
      let out = r.stdout || '';
      const stderr = r.stderr || '';
      if (expectPanic) out += (stderr.trim() ? `--- stderr ---\n${stderr.replace(/\\/g, '/').replace(/thread '([^']+)' \(\d+\)/g, "thread '$1'")}` : '') + `--- exit code: ${r.status} ---\n`;
      fs.mkdirSync(path.join(CODE, ch, 'out'), { recursive: true });
      fs.writeFileSync(path.join(CODE, ch, 'out', name + '.txt'), out.replace(/\r\n/g, '\n'));
    }
    passed++;
    console.log(`ok   ${label}${expectPanic ? ' (panic dung du kien)' : ''}`);
  }
}
console.log(`${passed}/${n} vi du chay dat; ${skipped} bo qua; ${buildOnly} chi bien dich; ${failed} loi.`);
process.exit(failed ? 1 : 0);
