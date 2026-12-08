#!/usr/bin/env node
// retro-digest-test.mjs — Tests git churn, rework clusters, Not-run audit, and LESSONS buckets.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runRetroDigest } from '../core/retro-digest.mjs';

let pass = 0;
let fail = 0;
function ok(cond, name, extra) {
  if (cond) {
    pass++;
    console.log(`  PASS ${name}`);
  } else {
    fail++;
    console.log(`  FAIL ${name}${extra !== undefined ? ` :: ${JSON.stringify(extra)}` : ''}`);
  }
}

function git(cwd, args, envExtra = {}) {
  const res = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
      ...envExtra,
    },
  });
  if (res.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${res.stderr}`);
  return res.stdout;
}

const dir = mkdtempSync(join(tmpdir(), 'rgk-retro-'));
try {
  git(dir, ['init', '-b', 'main']);
  writeFileSync(
    join(dir, '.governance.json'),
    JSON.stringify({
      schemaVersion: 1,
      project: { name: 'sample', sourceRoots: ['src/'], generatedPaths: ['dist/**'] },
      retro: { reworkWindowHours: 72, requireNotRunForRoots: ['src/'] },
    }),
    'utf8',
  );
  writeFileSync(
    join(dir, 'LESSONS.md'),
    [
      '# LESSONS',
      '## Active Lessons',
      '1. **Chronic lesson**',
      '   - Seen 3× / 3d (2026-12-01, 2026-12-02, 2026-12-03).',
      '2. **Acute lesson**',
      '   - Seen 3× / 1d (2026-12-04).',
      '3. **Watch lesson**',
      '   - Seen 2× / 2d (2026-12-05, 2026-12-06).',
    ].join('\n'),
    'utf8',
  );
  mkdirSync(join(dir, 'src'), { recursive: true });
  mkdirSync(join(dir, 'dist'), { recursive: true });

  // Commit 0: seed LESSONS
  git(dir, ['add', '.']);
  git(dir, ['commit', '-m', 'chore: init'], {
    GIT_AUTHOR_DATE: '2026-12-01T10:00:00Z',
    GIT_COMMITTER_DATE: '2026-12-01T10:00:00Z',
  });

  // Commit 1: feat(auth) WITH Ran + Not run
  writeFileSync(join(dir, 'src/auth.js'), 'export const a = 1;\n', 'utf8');
  writeFileSync(join(dir, 'dist/bundle.js'), 'bundle1\n', 'utf8');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-m', 'feat(auth): login flow', '-m', 'Ran: unit tests\nNot run: none'], {
    GIT_AUTHOR_DATE: '2026-12-05T10:00:00Z',
    GIT_COMMITTER_DATE: '2026-12-05T10:00:00Z',
  });

  // Commit 2: fix(auth) within 2h, missing Not run line
  writeFileSync(join(dir, 'src/auth.js'), 'export const a = 2;\n', 'utf8');
  writeFileSync(join(dir, 'dist/bundle.js'), 'bundle2\n', 'utf8');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-m', 'fix(auth): edge trim', '-m', 'Ran: auth tests passed'], {
    GIT_AUTHOR_DATE: '2026-12-05T12:00:00Z',
    GIT_COMMITTER_DATE: '2026-12-05T12:00:00Z',
  });

  // Commit 3: fix(auth) within 4h, missing ANY verify note
  writeFileSync(join(dir, 'src/auth.js'), 'export const a = 3;\n', 'utf8');
  writeFileSync(join(dir, 'dist/bundle.js'), 'bundle3\n', 'utf8');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-m', 'fix(auth): null guard'], {
    GIT_AUTHOR_DATE: '2026-12-05T14:00:00Z',
    GIT_COMMITTER_DATE: '2026-12-05T14:00:00Z',
  });

  const rep = runRetroDigest({ repoRoot: dir });
  ok(rep.history.totalCommits === 3, `scanned 3 commits after LESSONS update (got ${rep.history.totalCommits})`);
  ok(rep.history.reworkPairs.length === 2 && rep.history.reworkPairs[0].scope === 'auth', 'detected same-scope rework pairs', rep.history.reworkPairs);
  ok(
    rep.history.fixHotspots.length === 1 && rep.history.fixHotspots[0].file === 'src/auth.js',
    'flagged src/auth.js hotspot while excluding generated dist/bundle.js',
    rep.history.fixHotspots,
  );
  ok(rep.history.missingVerification.length === 1, 'flagged commit missing any verification note');
  ok(rep.history.missingNotRun.length === 1, 'flagged commit mentioning tests without Not run');
  ok(
    rep.lessons.chronic.length === 1 && rep.lessons.acute.length === 1 && rep.lessons.watchlist.length === 1,
    'classified chronic, acute, and watchlist LESSONS buckets accurately',
    { c: rep.lessons.chronic.length, a: rep.lessons.acute.length, w: rep.lessons.watchlist.length },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`\nSUMMARY retro-digest-test: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
