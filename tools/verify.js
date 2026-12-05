// Bien dich (khong canh bao) va chay moi vi du code/chapter-*/src/bin/*.rs, ghi output that vao code/chapter-*/out/<ten>.txt.
// Dung:  node tools/verify.js [--no-run] [chapter-04 chapter-05 ...]
// Chi dan trong file .rs (dong comment bat ky):
//   // verify: skip-run      -> chi bien dich (vd. can GPU NVIDIA, server chay mai)
//   // verify: allow-fail    -> chuong trinh co y panic/exit != 0; ghi ca stderr
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CODE = path.join(__dirname, '..', 'code');
const args = process.argv.slice(2);
const RUN = !args.includes('--no-run');
const only = args.filter((a) => !a.startsWith('--'));
const env = { ...process.env, RUSTFLAGS: (process.env.RUSTFLAGS || '') + ' -D warnings', CARGO_TERM_COLOR: 'never' };

const chapters = fs.readdirSync(CODE).filter((d) => /^chapter-\d+$/.test(d) && (!only.length || only.includes(d))).sort();
const pkgArgs = chapters.flatMap((c) => ['-p', c]);

// 1) Bien dich tat ca mot lan (nhanh hon build tung bin), canh bao = loi.
console.log(`cargo build ${chapters.length} chuong...`);
const b = spawnSync('cargo', ['build', '--release', '--bins', ...pkgArgs], { cwd: CODE, env, stdio: 'inherit' });
if (b.status !== 0) { console.error('Bien dich that bai.'); process.exit(1); }

// 2) Ten bin phai duy nhat trong workspace (tranh trung file output).
const seen = new Map();
let failed = 0, n = 0;
for (const ch of chapters) {
  const binDir = path.join(CODE, ch, 'src', 'bin');
  if (!fs.existsSync(binDir)) continue;
  for (const f of fs.readdirSync(binDir).filter((x) => x.endsWith('.rs')).sort()) {
    const name = f.replace(/\.rs$/, '');
    if (seen.has(name)) { console.error(`Trung ten bin '${name}': ${seen.get(name)} va ${ch}`); failed++; }
    seen.set(name, ch);
    n++;
    const src = fs.readFileSync(path.join(binDir, f), 'utf8');
    if (!RUN || /verify:\s*skip-run/.test(src)) { console.log(`ok   ${ch}/${name} (chi bien dich)`); continue; }
    const allowFail = /verify:\s*allow-fail/.test(src);
    const r = spawnSync('cargo', ['run', '-q', '--release', '-p', ch, '--bin', name], {
      cwd: CODE, env: { ...env, RUST_BACKTRACE: '0' }, encoding: 'utf8', timeout: 120000,
    });
    if (r.status !== 0 && !allowFail) {
      failed++;
      console.error(`FAIL ${ch}/${name} (exit ${r.status})\n${r.stdout}\n${r.stderr}`);
      continue;
    }
    let out = r.stdout;
    if (allowFail) out += (r.stderr.trim() ? `--- stderr ---\n${r.stderr.replace(/\\/g, '/').replace(/thread '([^']+)' \(\d+\)/g, "thread '$1'")}` : '') + `--- exit code: ${r.status} ---\n`;
    fs.mkdirSync(path.join(CODE, ch, 'out'), { recursive: true });
    fs.writeFileSync(path.join(CODE, ch, 'out', name + '.txt'), out.replace(/\r\n/g, '\n'));
    console.log(`ok   ${ch}/${name}`);
  }
}
console.log(`${n - failed}/${n} vi du dat.`);
process.exit(failed ? 1 : 0);
