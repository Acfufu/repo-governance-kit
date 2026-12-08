#!/usr/bin/env node
// gov-ratchet-test.mjs — Adversarial tests for core/gov-ratchet.mjs.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deepMerge, DEFAULT_CONFIG } from '../core/config.mjs';
import { inspectWorkflowSecurity, runGovRatchet } from '../core/gov-ratchet.mjs';

const KIT_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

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

function withTempRepo(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'rgk-ratchet-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function seedValidMinimalRepo(dir) {
  writeFileSync(join(dir, 'AGENTS.md'), 'See LESSONS.md, docs/DECISIONS.md, and retro-digest.\n', 'utf8');
  writeFileSync(join(dir, 'CLAUDE.md'), '@AGENTS.md\n@LESSONS.md\n', 'utf8');
  mkdirSync(join(dir, 'docs'), { recursive: true });
  writeFileSync(join(dir, 'docs/DECISIONS.md'), '# Decisions\n', 'utf8');
  writeFileSync(
    join(dir, 'LESSONS.md'),
    '# LESSONS\n\n## Active Lessons\n\n1. **Good entry**\n   - Rule.\n   - Seen 1× / 1d (2026-12-08).\n',
    'utf8',
  );
}

console.log('1. dogfooding repo-governance-kit itself:');
{
  const cfg = JSON.parse(readFileSync(join(KIT_ROOT, '.governance.json'), 'utf8'));
  const res = runGovRatchet(KIT_ROOT, deepMerge(DEFAULT_CONFIG, cfg));
  ok(res.ok && res.failed === 0, `repo-governance-kit passes own gov-ratchet (${res.passed} passed)`, res.sections.flatMap((s) => s.checks.filter((c) => !c.ok)));

  const licenseTxt = readFileSync(join(KIT_ROOT, 'LICENSE'), 'utf8');
  const licenseNorm = licenseTxt.replace(/\s+/g, ' ');
  ok(
    licenseTxt.includes('9. Accepting Warranty or Additional Liability.') &&
      licenseNorm.includes('deliberate and grossly negligent acts') &&
      licenseTxt.includes('Copyright 2026 Acfufu'),
    'root LICENSE contains full verbatim Apache-2.0 Sections 1-9 text',
  );

  const ownReleaseYml = readFileSync(join(KIT_ROOT, '.github/workflows/release.yml'), 'utf8');
  ok(
    ownReleaseYml.includes('POLL_INTERVAL_MS') && ownReleaseYml.includes('CHANGELOG.md'),
    'repo release.yml polls for CI completion and extracts CHANGELOG notes',
  );

  const changelogTxt = readFileSync(join(KIT_ROOT, 'CHANGELOG.md'), 'utf8');
  ok(changelogTxt.includes('## [0.1.0]'), 'CHANGELOG.md contains [0.1.0] release section');
}

console.log('2. adversarial LESSONS & CLAUDE wiring checks:');
withTempRepo((dir) => {
  seedValidMinimalRepo(dir);
  const cfg = deepMerge(DEFAULT_CONFIG, { memory: { lessons: { maxLines: 12, warnLines: 9 } } });
  ok(runGovRatchet(dir, cfg).ok, 'valid minimal repo passes');

  // Legacy single-axis Seen line must fail
  writeFileSync(join(dir, 'LESSONS.md'), '# LESSONS\n\n## Active Lessons\n\n1. **Old format**\n   - Seen 3× (2026-12-08).\n', 'utf8');
  const legacyRes = runGovRatchet(dir, cfg);
  ok(!legacyRes.ok, 'rejects legacy single-axis Seen line');

  // D > N must fail
  writeFileSync(join(dir, 'LESSONS.md'), '# LESSONS\n\n## Active Lessons\n\n1. **Bad D**\n   - Seen 1× / 2d (2026-12-01, 2026-12-02).\n', 'utf8');
  ok(!runGovRatchet(dir, cfg).ok, 'rejects Seen where D > N');

  // Line cap breach must fail
  writeFileSync(join(dir, 'LESSONS.md'), `# LESSONS\n${'\n'.repeat(15)}## Active Lessons\n`, 'utf8');
  ok(!runGovRatchet(dir, cfg).ok, 'rejects LESSONS.md exceeding maxLines');

  // HTML comment examples inside Active Lessons must be ignored
  writeFileSync(
    join(dir, 'LESSONS.md'),
    '# LESSONS\n\n## Active Lessons\n\n<!--\n1. **Example title**\n   - Seen 1× / 1d (YYYY-MM-DD).\n-->\n',
    'utf8',
  );
  ok(runGovRatchet(dir, cfg).ok, 'ignores HTML comment placeholder blocks inside Active Lessons');

  // CLAUDE importing DECISIONS.md must fail context-budget check
  seedValidMinimalRepo(dir);
  writeFileSync(join(dir, 'CLAUDE.md'), '@AGENTS.md\n@LESSONS.md\n@docs/DECISIONS.md\n', 'utf8');
  ok(!runGovRatchet(dir, cfg).ok, 'rejects CLAUDE.md importing docs/DECISIONS.md');
});

console.log('3. workflow security & CI/Release alignment:');
{
  const unsafeTriage = 'permissions:\n  contents: write\nsteps:\n  - uses: actions/checkout@v4\n  - run: echo "${{ github.event.pull_request.title }}"\n';
  const unsafeRelease = 'on:\n  pull_request_target:\n';
  const findings = inspectWorkflowSecurity(unsafeTriage, unsafeRelease);
  ok(findings.filter((f) => !f.ok).length === 5, 'flags all 5 unsafe workflow invariants', findings);

  const inlineTagsRelease = 'on:\n  push:\n    tags: ["v*"]\ndraft: true\n';
  const inlineFindings = inspectWorkflowSecurity(null, inlineTagsRelease);
  ok(inlineFindings.every((f) => f.ok), 'accepts inline YAML tags array in release.yml', inlineFindings);

  const branchPushRelease = 'on:\n  push:\n    branches: [main]\n    tags: ["v*"]\ndraft: true\n';
  const branchFindings = inspectWorkflowSecurity(null, branchPushRelease);
  ok(branchFindings.some((f) => !f.ok), 'rejects release.yml triggering on branches as well as tags', branchFindings);

  withTempRepo((dir) => {
    seedValidMinimalRepo(dir);
    mkdirSync(join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(join(dir, '.github/workflows/ci.yml'), 'jobs:\n  test:\n    name: Core Suite\n    runs-on: ubuntu-latest\n', 'utf8');
    writeFileSync(join(dir, '.github/workflows/release.yml'), 'on:\n  push:\n    tags: ["v*"]\npermissions:\n  checks: read\ndraft: true\nchecks.listForRef\n', 'utf8');
    const cfg = deepMerge(DEFAULT_CONFIG, { workflows: { enforceCiReleaseAlignment: true, enforceWorkflowSecurity: true } });
    const res = runGovRatchet(dir, cfg);
    const failedNames = res.sections.flatMap((s) => s.checks.filter((c) => !c.ok).map((c) => c.name));
    ok(
      !res.ok &&
        failedNames.length === 1 &&
        failedNames[0] === 'release.yml CI gate checks every named job in ci.yml',
      'rejects release.yml solely for omitting CI job name "Core Suite"',
      failedNames,
    );
  });
}

console.log('3b. pr-triage script execution (glob generatedPaths, bot skip & zero-dep):');
{
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  function extractActionScript(yml) {
    const m = yml.match(/^\s*script:\s*\|\r?\n([\s\S]*)$/m);
    if (!m) throw new Error('Missing script: | block');
    const lines = m[1].split(/\r?\n/);
    const firstNonEmpty = lines.find((l) => l.trim().length > 0) || '';
    const indent = firstNonEmpty.match(/^(\s*)/)[1].length;
    const body = [];
    for (const line of lines) {
      if (line.trim() === '') {
        body.push('');
        continue;
      }
      const lead = line.match(/^(\s*)/)[1].length;
      if (lead < indent) break;
      body.push(line.slice(indent));
    }
    return body.join('\n');
  }

  async function runTriageScript(scriptSrc, { pr, files, existingComments = [] }) {
    const addedLabels = [];
    const createdComments = [];
    const updatedComments = [];
    const core = { info: () => {}, warning: () => {} };
    const github = {
      paginate: async (fn) => fn(),
      rest: {
        pulls: { listFiles: async () => files },
        issues: {
          listComments: async () => existingComments,
          addLabels: async ({ labels }) => addedLabels.push(...labels),
          removeLabel: async () => {},
          createComment: async ({ body }) => createdComments.push(body),
          updateComment: async ({ body }) => updatedComments.push(body),
        },
      },
    };
    const context = { repo: { owner: 'org', repo: 'repo' }, payload: { pull_request: pr } };
    const fn = new AsyncFunction('context', 'github', 'core', scriptSrc);
    await fn(context, github, core);
    return { addedLabels, createdComments, updatedComments };
  }

  const tplYml = readFileSync(join(KIT_ROOT, 'templates/github/pr-triage.yml'), 'utf8')
    .replace('{{SOURCE_ROOTS_JSON}}', JSON.stringify(['src/']))
    .replace('{{UI_PATHS_JSON}}', JSON.stringify([]))
    .replace('{{GENERATED_PATHS_JSON}}', JSON.stringify(['dist/**']));
  const tplScript = extractActionScript(tplYml);

  const validBody = [
    '## Summary',
    'Describe a behavioral change in detail.',
    '## AI Assistance Disclosure',
    '- Usage: None',
    '## Verification & Tests',
    '- Not run: None',
    '## Red-Lines & Compliance Checklist',
    '- [x] Reviewed everything',
  ].join('\n');

  const genOnlyRes = await runTriageScript(tplScript, {
    pr: { number: 1, draft: false, user: { login: 'alice', type: 'User' }, body: validBody, labels: [] },
    files: [{ filename: 'dist/bundle.js', additions: 10, deletions: 2 }],
  });
  ok(
    genOnlyRes.createdComments.some((c) => c.includes('Generated artifact modified without source edits')),
    'template pr-triage catches dist/bundle.js edit against dist/** generatedPaths glob',
    genOnlyRes.createdComments,
  );

  const genWithSrcRes = await runTriageScript(tplScript, {
    pr: { number: 10, draft: false, user: { login: 'alice', type: 'User' }, body: validBody, labels: [] },
    files: [
      { filename: 'src/index.js', additions: 5, deletions: 1 },
      { filename: 'dist/bundle.js', additions: 600, deletions: 200 },
    ],
  });
  ok(
    genWithSrcRes.createdComments.length === 0 && !genWithSrcRes.addedLabels.includes('needs-triage'),
    'template pr-triage allows dist/bundle.js rebuild with src/ edit and excludes dist/** from large-PR line threshold',
    genWithSrcRes,
  );

  const ownYml = readFileSync(join(KIT_ROOT, '.github/workflows/pr-triage.yml'), 'utf8');
  const ownScript = extractActionScript(ownYml);
  const botRes = await runTriageScript(ownScript, {
    pr: { number: 2, draft: false, user: { login: 'dependabot[bot]', type: 'Bot' }, body: '', labels: [] },
    files: [{ filename: 'core/config.mjs', additions: 1, deletions: 1 }],
  });
  ok(
    botRes.createdComments.length === 0 && botRes.addedLabels.length === 0,
    'repo pr-triage skips bot PRs cleanly without commenting',
    botRes,
  );

  const validSrcRes = await runTriageScript(ownScript, {
    pr: { number: 20, draft: false, user: { login: 'alice', type: 'User' }, body: validBody, labels: [] },
    files: [{ filename: 'core/config.mjs', additions: 3, deletions: 1 }],
  });
  ok(
    validSrcRes.createdComments.length === 0 && !validSrcRes.addedLabels.includes('needs-triage'),
    'repo pr-triage passes valid source PR cleanly',
    validSrcRes,
  );

  const missingNotRunBody = validBody.replace('- Not run: None\n', '');
  const missingNotRunRes = await runTriageScript(ownScript, {
    pr: { number: 21, draft: false, user: { login: 'alice', type: 'User' }, body: missingNotRunBody, labels: [] },
    files: [{ filename: 'core/config.mjs', additions: 3, deletions: 1 }],
  });
  ok(
    missingNotRunRes.createdComments.some((c) => c.includes('Missing explicit "Not run" disclosure')) &&
      missingNotRunRes.addedLabels.includes('needs-triage'),
    'repo pr-triage flags source PR missing Not run disclosure',
    missingNotRunRes,
  );

  const depRes = await runTriageScript(ownScript, {
    pr: { number: 3, draft: false, user: { login: 'alice', type: 'User' }, body: validBody, labels: [] },
    files: [{ filename: 'package.json', additions: 5, deletions: 0 }],
  });
  ok(
    depRes.createdComments.some((c) => c.includes('Zero-dependency violation')),
    'repo pr-triage rejects package.json addition',
    depRes.createdComments,
  );
}

console.log('4. tracked hygiene & zero-dep root inside git repo:');
withTempRepo((dir) => {
  seedValidMinimalRepo(dir);
  mkdirSync(join(dir, 'src'), { recursive: true });
  writeFileSync(join(dir, 'src/package.json'), '{}\n', 'utf8');
  spawnSync('git', ['init', '-b', 'main'], { cwd: dir });
  spawnSync('git', ['add', '.'], { cwd: dir });
  const cfg = deepMerge(DEFAULT_CONFIG, { hygiene: { zeroDependencyRoots: ['src/'] } });
  const res = runGovRatchet(dir, cfg);
  ok(!res.ok, 'rejects tracked package.json inside zeroDependencyRoots');
});

console.log(`\nSUMMARY gov-ratchet-test: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
