#!/usr/bin/env node
// Copyright 2026 Acfufu
// SPDX-License-Identifier: Apache-2.0
// Source: https://github.com/Acfufu/repo-governance-kit
//
// bootstrap.mjs — Non-destructive governance initializer and upgrader.
// Zero external dependencies; Node.js >= 20 standard library only.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deepMerge, DEFAULT_CONFIG, getCliArg, hasCliFlag, toPosixPath } from '../core/config.mjs';

const KIT_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const KIT_PLUGIN = JSON.parse(readFileSync(join(KIT_ROOT, 'plugin.json'), 'utf8'));
const KIT_REPO_URL = KIT_PLUGIN.repository || 'https://github.com/Acfufu/repo-governance-kit';
const KIT_META = {
  name: KIT_PLUGIN.name || 'repo-governance-kit',
  version: KIT_PLUGIN.version || '0.1.0',
  repository: KIT_REPO_URL,
};
const CORE_FILES = [
  'config.mjs',
  'baseline-ratchet.mjs',
  'retro-digest.mjs',
  'gov-ratchet.mjs',
  'check-runner.mjs',
];
const ATTRIBUTION_FILES = ['NOTICE', 'LICENSE'];

const VALID_PROFILES = new Set(['lite', 'standard', 'strict-oss']);
const VALID_LANGS = new Set(['en', 'zh', 'bilingual']);
const VALID_STACKS = new Set(['auto', 'node', 'python', 'go', 'rust', 'swift', 'generic']);

/** Detect project language stack, source directories, tests, and scripts heuristically. */
export function detectProjectTraits(targetRoot, stackOverride = 'auto') {
  const has = (rel) => existsSync(join(targetRoot, rel));

  let stack = stackOverride;
  if (stack === 'auto') {
    if (has('Cargo.toml')) stack = 'rust';
    else if (has('go.mod')) stack = 'go';
    else if (has('pyproject.toml') || has('setup.py') || has('requirements.txt')) stack = 'python';
    else if (has('Package.swift')) stack = 'swift';
    else if (has('package.json') || has('app') || has('src')) stack = 'node';
    else stack = 'generic';
  }

  const candidateSrc = ['src', 'app', 'lib', 'pkg', 'cmd', 'Sources'];
  const foundSrc = candidateSrc.filter((d) => has(d)).map((d) => `${d}/`);
  const sourceRoots = foundSrc.length > 0 ? foundSrc : ['src/'];

  const candidateGen = ['dist', 'build', '.next', 'target'];
  const generatedPaths = candidateGen.filter((d) => has(d)).map((d) => `${d}/**`);

  const testDir = has('tests') ? 'tests' : has('test') ? 'test' : 'tests';

  const syntax = {
    jsRoots: stack === 'node' || sourceRoots.includes('app/') || sourceRoots.includes('src/') ? sourceRoots.map((s) => s.replace(/\/$/, '')) : [],
    shellScripts: [],
    bashScripts: [],
    powershellScripts: [],
    pythonRoots: stack === 'python' ? sourceRoots.map((s) => s.replace(/\/$/, '')) : [],
  };

  if (has('.githooks/pre-commit')) syntax.shellScripts.push('.githooks/pre-commit');

  // Inspect top-level scripts folder if present for shell/ps1 files
  for (const scriptDir of ['scripts', 'bin']) {
    const absDir = join(targetRoot, scriptDir);
    if (!existsSync(absDir)) continue;
    for (const ent of readdirSync(absDir, { withFileTypes: true })) {
      if (!ent.isFile()) continue;
      const rel = `${scriptDir}/${ent.name}`;
      if (ent.name.endsWith('.sh')) syntax.bashScripts.push(rel);
      else if (ent.name.endsWith('.ps1')) syntax.powershellScripts.push(rel);
    }
  }

  // Filter jsRoots to directories that actually contain at least one .js/.mjs file when auto-detected
  if (stack !== 'node') {
    syntax.jsRoots = [];
  }

  const uiCandidates = ['src/components', 'src/pages', 'src/app', 'app/payload/src', 'frontend'];
  const uiPaths = uiCandidates.filter((d) => has(d)).map((d) => `${d}/`);

  const hasLicense = existsSync(join(targetRoot, 'LICENSE'));
  return {
    name: basename(targetRoot) || 'project',
    stack,
    sourceRoots,
    generatedPaths,
    uiPaths,
    testDir,
    syntax,
    hasPackageJson: has('package.json'),
    hasPyproject: has('pyproject.toml'),
    hasCargo: has('Cargo.toml'),
    hasLicense,
  };
}

function pickTemplate(relCandidates) {
  for (const rel of relCandidates) {
    const abs = join(KIT_ROOT, 'templates', rel);
    if (existsSync(abs)) return readFileSync(abs, 'utf8');
  }
  throw new Error(`No matching template found among: ${relCandidates.join(', ')}`);
}

function renderTemplate(raw, vars) {
  let out = raw;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{{${k}}}`, String(v));
  }
  return out;
}

function extractMarkedBlock(text, startMarker, endMarker) {
  const s = text.indexOf(startMarker);
  const e = text.indexOf(endMarker);
  if (s < 0 || e < 0 || e < s) return null;
  return text.slice(s, e + endMarker.length);
}

/**
 * Idempotently insert or update a managed block delimited by `startMarker`..`endMarker`.
 * Never alters prose outside the managed block.
 */
export function mergeManagedBlock(existingContent, fullTemplateContent, startMarker, endMarker, { mode = 'append' } = {}) {
  const freshBlock = extractMarkedBlock(fullTemplateContent, startMarker, endMarker);
  if (!freshBlock) {
    throw new Error(`Template missing managed markers ${startMarker} .. ${endMarker}`);
  }
  if (existingContent === null) {
    return { content: fullTemplateContent, action: 'created' };
  }

  const s = existingContent.indexOf(startMarker);
  const e = existingContent.indexOf(endMarker);
  if (s >= 0 && e >= s) {
    const next = existingContent.slice(0, s) + freshBlock + existingContent.slice(e + endMarker.length);
    return {
      content: next,
      action: next === existingContent ? 'unchanged' : 'updated-block',
    };
  }

  if (mode === 'prepend') {
    const sep = existingContent.startsWith('\n') ? '\n' : '\n\n';
    return { content: `${freshBlock}${sep}${existingContent}`, action: 'prepended-block' };
  }

  if (mode === 'hook-before-exit') {
    const exitMatch = /\nexit\s+0\s*$/.exec(existingContent);
    if (exitMatch) {
      const idx = exitMatch.index;
      return {
        content: `${existingContent.slice(0, idx)}\n\n${freshBlock}\n${existingContent.slice(idx)}`,
        action: 'merged-hook',
      };
    }
  }

  const tailSep = existingContent.endsWith('\n') ? '\n' : '\n\n';
  return { content: `${existingContent}${tailSep}${freshBlock}\n`, action: 'appended-block' };
}

function buildGovernanceObject({
  traits,
  targetRoot,
  profile,
  lang,
  toolsDir,
  zeroDep,
  includeDecisions,
  includeFacts,
  includeHandoff,
  includePrTriage,
}) {
  const isStrict = profile === 'strict-oss';
  const isStandardOrUp = profile === 'standard' || isStrict;

  const verifyCmdByStack = {
    python: 'pytest',
    go: 'go test',
    rust: 'cargo test',
    swift: 'swift test',
  };
  const extraVerify = verifyCmdByStack[traits.stack] ? `|${verifyCmdByStack[traits.stack].replace(/\s+/g, '\\s+')}` : '';

  const syntax = {
    ...traits.syntax,
    jsRoots: [...new Set([...(traits.syntax.jsRoots || []), toolsDir])],
    shellScripts: [...new Set([...(traits.syntax.shellScripts || []), '.githooks/pre-commit'])],
  };

  const zeroDependencyRoots = zeroDep ? traits.sourceRoots : [];

  const hasLicense = existsSync(join(targetRoot, 'LICENSE'));
  let detectedSpdx = '';
  if (hasLicense) {
    const licTxt = readFileSync(join(targetRoot, 'LICENSE'), 'utf8');
    if (licTxt.includes('Apache License')) detectedSpdx = 'Apache-2.0';
    else if (licTxt.includes('MIT License')) detectedSpdx = 'MIT';
    else if (licTxt.includes('GNU GENERAL PUBLIC LICENSE') && licTxt.includes('Version 3')) detectedSpdx = 'GPL-3.0';
  }

  const requiredCommunityFiles = isStrict
    ? [
        ...(hasLicense ? ['LICENSE'] : []),
        'CONTRIBUTING.md',
        'SECURITY.md',
        '.github/CODEOWNERS',
        '.github/PULL_REQUEST_TEMPLATE.md',
        '.github/dependabot.yml',
        '.github/release.yml',
      ]
    : [];

  let versionSync = { enabled: false, source: { path: '', regex: '' }, targets: [] };
  if (traits.hasPackageJson) {
    versionSync = {
      enabled: false,
      source: { path: 'package.json', regex: '"version"\\s*:\\s*"([^"]+)"' },
      targets: [],
    };
  } else if (traits.hasCargo) {
    versionSync = {
      enabled: false,
      source: { path: 'Cargo.toml', regex: '^version\\s*=\\s*"([^"]+)"' },
      targets: [],
    };
  } else if (traits.hasPyproject) {
    versionSync = {
      enabled: false,
      source: { path: 'pyproject.toml', regex: '^version\\s*=\\s*"([^"]+)"' },
      targets: [],
    };
  }

  return deepMerge(DEFAULT_CONFIG, {
    schemaVersion: 1,
    kit: KIT_META,
    profile,
    lang,
    project: {
      name: traits.name,
      sourceRoots: traits.sourceRoots,
      generatedPaths: traits.generatedPaths,
      uiPaths: traits.uiPaths,
      releaseCommitRegex: `^(?:chore\\(release\\):\\s*v|${traits.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} v)(\\d+\\.\\d+\\.\\d+)`,
    },
    memory: {
      agents: 'AGENTS.md',
      claude: 'CLAUDE.md',
      decisions: 'docs/DECISIONS.md',
      facts: 'docs/FACTS.md',
      handoff: 'HANDOFF.md',
      requireDecisions: includeDecisions,
      requireClaudeWiring: true,
      claudeMustNotImport: ['DECISIONS.md', 'FACTS.md'],
      lessons: {
        path: 'LESSONS.md',
        maxLines: 150,
        warnLines: 135,
        chronicDays: 3,
        acuteHits: 3,
      },
    },
    retro: {
      reworkWindowHours: 72,
      requireNotRunForRoots: traits.sourceRoots,
      auditVerification: isStandardOrUp || isStrict,
      verifySignalRegex: `\\b(?:check|tests?|suites?|asserts?|red\\s*check|break\\s*check|ran:|verified|passed${extraVerify})\\b|离线|活体`,
      notRunSignalRegex: '\\bnot\\s*run\\b|未验证|未运行',
    },
    hygiene: {
      zeroDependencyRoots,
      requiredCommunityFiles,
    },
    versionSync,
    licenseSync: {
      enabled: Boolean(isStrict && detectedSpdx && existsSync(join(targetRoot, 'README.md'))),
      spdxId: detectedSpdx || 'Apache-2.0',
      files: ['LICENSE', 'README.md'],
    },
    workflows: {
      enforcePrNotRun: includePrTriage,
      enforceCiReleaseAlignment: isStrict,
      enforceWorkflowSecurity: includePrTriage || isStrict,
      prTemplate: '.github/PULL_REQUEST_TEMPLATE.md',
      prTriageWorkflow: '.github/workflows/pr-triage.yml',
      ciWorkflow: '.github/workflows/ci.yml',
      releaseWorkflow: '.github/workflows/release.yml',
    },
    runner: {
      toolsDir,
      testDir: traits.testDir,
      testFileSuffix: '-test.mjs',
      fastCmd: `node ${toolsDir}/check-runner.mjs --fast`,
      syntax,
      suites: [],
    },
  });
}

function buildDomainRows({ toolsDir, testDir, includeDecisions, includeFacts, lang }) {
  if (lang === 'zh') {
    const rows = [
      `  - 核心源模块改动 → \`LESSONS.md\`${includeDecisions ? ' + `docs/DECISIONS.md`' : ''}`,
      `  - 测试与反假绿验收 → \`${testDir}/\` + \`${toolsDir}/gov-ratchet.mjs\``,
    ];
    if (includeFacts) rows.push('  - 外部环境/依赖怪癖 → `docs/FACTS.md`');
    return rows.join('\n');
  }
  const rows = [
    `  - Source & architecture changes -> \`LESSONS.md\`${includeDecisions ? ' + `docs/DECISIONS.md`' : ''}`,
    `  - Testing & anti-false-green checks -> \`${testDir}/\` + \`${toolsDir}/gov-ratchet.mjs\``,
  ];
  if (includeFacts) rows.push('  - External runtime/dependency quirks -> `docs/FACTS.md`');
  return rows.join('\n');
}

/**
 * Bootstrap or upgrade `targetRoot` with `repo-governance-kit`.
 * Returns a structured report of every planned/executed file operation.
 */
export function runBootstrap(options = {}) {
  const targetRoot = resolve(options.target || process.cwd());
  const profile = options.profile || 'standard';
  const lang = options.lang || 'en';
  const stackOpt = options.stack || 'auto';
  const toolsDir = toPosixPath(options.toolsDir || 'tools/gov').replace(/\/+$/, '');
  const upgrade = Boolean(options.upgrade);
  const dryRun = Boolean(options.dryRun);

  if (!VALID_PROFILES.has(profile)) throw new Error(`Invalid --profile "${profile}"`);
  if (!VALID_LANGS.has(lang)) throw new Error(`Invalid --lang "${lang}"`);
  if (!VALID_STACKS.has(stackOpt)) throw new Error(`Invalid --stack "${stackOpt}"`);

  const traits = detectProjectTraits(targetRoot, stackOpt);
  if (options.sourceRoots?.length) traits.sourceRoots = options.sourceRoots;
  if (options.generatedPaths?.length) traits.generatedPaths = options.generatedPaths;
  if (options.uiPaths?.length) traits.uiPaths = options.uiPaths;

  const isStrict = profile === 'strict-oss';
  const isStandardOrUp = profile === 'standard' || isStrict;
  const includeDecisions = options.withDecisions ?? isStandardOrUp;
  const includeFacts = options.withFacts ?? isStandardOrUp;
  const includeHandoff = options.withHandoff ?? isStrict;
  const includeAgentInstall = Boolean(options.withAgentInstall);
  const includePrTriage = options.withPrTriage ?? isStrict;
  const zeroDep = Boolean(options.zeroDep);

  const today = new Date().toISOString().slice(0, 10);
  const fastCmd = `node ${toolsDir}/check-runner.mjs --fast`;
  const checkCmd = `node ${toolsDir}/check-runner.mjs`;
  const retroCmd = `node ${toolsDir}/retro-digest.mjs`;

  const vars = {
    PROJECT_NAME: traits.name,
    PROFILE: profile,
    DATE: today,
    TOOLS_DIR: toolsDir,
    TEST_DIR: traits.testDir,
    SOURCE_ROOTS_LABEL: traits.sourceRoots.join(', '),
    SOURCE_ROOTS_JSON: JSON.stringify(traits.sourceRoots),
    UI_PATHS_JSON: JSON.stringify(traits.uiPaths),
    GENERATED_PATHS_JSON: JSON.stringify(traits.generatedPaths),
    STACK_LABEL: traits.stack,
    FAST_CMD: fastCmd,
    CHECK_CMD: checkCmd,
    RETRO_CMD: retroCmd,
    LESSONS_MAX_LINES: 150,
    LESSONS_WARN_LINES: 135,
    CHRONIC_DAYS: 3,
    ACUTE_HITS: 3,
    DECISIONS_READ_LINE: includeDecisions ? ' Also check [docs/DECISIONS.md](docs/DECISIONS.md) before changing architecture or UX.' : '',
    DECISIONS_READ_LINE_ZH: includeDecisions ? '涉及产品/交互/架构边界前，先读 [docs/DECISIONS.md](docs/DECISIONS.md)。' : '',
    DECISIONS_READ_LINE_BI: includeDecisions ? ' Check [docs/DECISIONS.md](docs/DECISIONS.md) before architectural changes.' : '',
    HANDOFF_DECISIONS_LINK: includeDecisions ? ' · Decisions: [docs/DECISIONS.md](docs/DECISIONS.md)' : '',
    HANDOFF_DECISIONS_LINK_ZH: includeDecisions ? ' · 决策账本：[docs/DECISIONS.md](docs/DECISIONS.md)' : '',
    DOMAIN_ROUTING_ROWS: buildDomainRows({ toolsDir, testDir: traits.testDir, includeDecisions, includeFacts, lang: 'en' }),
    DOMAIN_ROUTING_ROWS_ZH: buildDomainRows({ toolsDir, testDir: traits.testDir, includeDecisions, includeFacts, lang: 'zh' }),
    EXTRA_FORBIDDEN_CASES: zeroDep
      ? '      package.json|package-lock.json|yarn.lock|pnpm-lock.yaml|bun.lockb|*/node_modules/*)\n        blocked="${blocked}\n  - ${path} (zero-dependency guardrail)"\n        ;;'
      : '      # Add project-specific forbidden paths here',
  };

  const operations = [];
  const writeTarget = (relPath, content, { executable = false, overwrite = false, markerSpec = null } = {}) => {
    const absPath = join(targetRoot, relPath);
    const exists = existsSync(absPath);

    if (markerSpec) {
      const existing = exists ? readFileSync(absPath, 'utf8') : null;
      const merged = mergeManagedBlock(existing, content, markerSpec.start, markerSpec.end, { mode: markerSpec.mode });
      operations.push({ path: relPath, action: merged.action });
      if (!dryRun && merged.action !== 'unchanged') {
        mkdirSync(dirname(absPath), { recursive: true });
        writeFileSync(absPath, merged.content, 'utf8');
        if (executable) chmodSync(absPath, 0o755);
      }
      return;
    }

    if (exists && !overwrite) {
      operations.push({ path: relPath, action: 'skipped-existing' });
      return;
    }
    if (exists && readFileSync(absPath, 'utf8') === content) {
      operations.push({ path: relPath, action: 'unchanged' });
      return;
    }

    operations.push({ path: relPath, action: exists ? 'updated' : 'created' });
    if (!dryRun) {
      mkdirSync(dirname(absPath), { recursive: true });
      writeFileSync(absPath, content, 'utf8');
      if (executable) chmodSync(absPath, 0o755);
    }
  };

  // 1. Always vendor zero-dependency core engines and Apache-2.0 attribution files (overwritten on --upgrade)
  for (const file of CORE_FILES) {
    const src = readFileSync(join(KIT_ROOT, 'core', file), 'utf8');
    writeTarget(`${toolsDir}/${file}`, src, {
      overwrite: upgrade,
      executable: file !== 'config.mjs',
    });
  }
  for (const file of ATTRIBUTION_FILES) {
    const src = readFileSync(join(KIT_ROOT, file), 'utf8');
    writeTarget(`${toolsDir}/${file}`, src, {
      overwrite: upgrade,
      executable: false,
    });
  }

  // 2. Configuration (never overwritten on --upgrade so user tweaks survive)
  const govCfg = buildGovernanceObject({
    traits,
    targetRoot,
    profile,
    lang,
    toolsDir,
    zeroDep,
    includeDecisions,
    includeFacts,
    includeHandoff,
    includePrTriage,
  });
  writeTarget('.governance.json', `${JSON.stringify(govCfg, null, 2)}\n`, { overwrite: false });

  // 3. Memory documents
  const agentsTpl = pickTemplate([`memory/AGENTS.${lang}.md`, 'memory/AGENTS.en.md']);
  writeTarget('AGENTS.md', renderTemplate(agentsTpl, vars), {
    markerSpec: { start: '<!-- GOV:START -->', end: '<!-- GOV:END -->', mode: 'append' },
  });

  const claudeTpl = pickTemplate(['memory/CLAUDE.md']);
  writeTarget('CLAUDE.md', renderTemplate(claudeTpl, vars), {
    markerSpec: { start: '<!-- GOV:START -->', end: '<!-- GOV:END -->', mode: 'prepend' },
  });

  const lessonsTpl = pickTemplate([`memory/LESSONS.${lang}.md`, 'memory/LESSONS.en.md']);
  writeTarget('LESSONS.md', renderTemplate(lessonsTpl, vars), { overwrite: false });

  if (includeDecisions) {
    const decTpl = pickTemplate([`memory/DECISIONS.${lang}.md`, 'memory/DECISIONS.en.md']);
    writeTarget('docs/DECISIONS.md', renderTemplate(decTpl, vars), { overwrite: false });
  }
  if (includeFacts) {
    const factsLang = lang === 'bilingual' ? 'en' : lang;
    const factsTpl = pickTemplate([`memory/FACTS.${factsLang}.md`, 'memory/FACTS.en.md']);
    writeTarget('docs/FACTS.md', renderTemplate(factsTpl, vars), { overwrite: false });
  }
  if (includeHandoff) {
    const hoLang = lang === 'bilingual' ? 'en' : lang;
    const hoTpl = pickTemplate([`memory/HANDOFF.${hoLang}.md`, 'memory/HANDOFF.en.md']);
    writeTarget('HANDOFF.md', renderTemplate(hoTpl, vars), { overwrite: false });
  }
  if (includeAgentInstall) {
    const aiLang = lang === 'bilingual' ? 'en' : lang;
    const aiTpl = pickTemplate([`memory/AGENT-INSTALL.${aiLang}.md`, 'memory/AGENT-INSTALL.en.md']);
    writeTarget('AGENT-INSTALL.md', renderTemplate(aiTpl, vars), { overwrite: false });
  }

  // 4. Local pre-commit hook (idempotent block merge)
  const hookTpl = pickTemplate(['hooks/pre-commit.sh']);
  writeTarget('.githooks/pre-commit', renderTemplate(hookTpl, vars), {
    executable: true,
    markerSpec: { start: '# GOV:START', end: '# GOV:END', mode: 'hook-before-exit' },
  });

  // 5. GitHub collaboration artifacts by profile
  if (profile === 'standard' && !includePrTriage) {
    writeTarget(
      '.github/PULL_REQUEST_TEMPLATE.md',
      renderTemplate(pickTemplate(['github/PULL_REQUEST_TEMPLATE.standard.md']), vars),
      { overwrite: false },
    );
  }

  if (isStrict || includePrTriage) {
    writeTarget(
      '.github/PULL_REQUEST_TEMPLATE.md',
      renderTemplate(pickTemplate(['github/PULL_REQUEST_TEMPLATE.strict.md']), vars),
      { overwrite: false },
    );
    writeTarget(
      '.github/workflows/pr-triage.yml',
      renderTemplate(pickTemplate(['github/pr-triage.yml']), vars),
      { overwrite: false },
    );
  }

  if (isStandardOrUp) {
    writeTarget('.github/workflows/ci.yml', renderTemplate(pickTemplate(['github/ci.yml']), vars), { overwrite: false });
  }

  if (isStrict) {
    writeTarget('.github/workflows/release.yml', renderTemplate(pickTemplate(['github/release.yml']), vars), { overwrite: false });
    writeTarget('.github/release.yml', renderTemplate(pickTemplate(['github/release-notes-config.yml']), vars), { overwrite: false });
    writeTarget('.github/CODEOWNERS', renderTemplate(pickTemplate(['github/CODEOWNERS']), vars), { overwrite: false });
    writeTarget('.github/dependabot.yml', renderTemplate(pickTemplate(['github/dependabot.yml']), vars), { overwrite: false });
    writeTarget('CONTRIBUTING.md', renderTemplate(pickTemplate(['github/CONTRIBUTING.md']), vars), { overwrite: false });
    writeTarget('SECURITY.md', renderTemplate(pickTemplate(['github/SECURITY.md']), vars), { overwrite: false });
  }

  return {
    targetRoot,
    profile,
    lang,
    stack: traits.stack,
    toolsDir,
    upgrade,
    dryRun,
    detected: traits,
    operations,
  };
}

function main() {
  const argv = process.argv.slice(2);
  if (hasCliFlag(argv, '-h') || hasCliFlag(argv, '--help')) {
    console.log([
      'Usage: node scripts/bootstrap.mjs [options]',
      '  --target <dir>            Target repository root (default: cwd)',
      '  --profile <p>             lite | standard | strict-oss (default: standard)',
      '  --lang <l>                en | zh | bilingual (default: en)',
      '  --stack <s>               auto | node | python | go | rust | swift | generic',
      '  --tools-dir <rel>         Where to place zero-dep core scripts (default: tools/gov)',
      '  --source-roots a,b        Override detected source roots',
      '  --generated-paths a,b     Override detected generated paths',
      '  --ui-paths a,b            Override detected UI paths',
      '  --zero-dep                Enforce zero npm manifests inside sourceRoots',
      '  --with-decisions          Force include docs/DECISIONS.md',
      '  --with-facts              Force include docs/FACTS.md',
      '  --with-handoff            Force include HANDOFF.md',
      '  --with-agent-install      Include AGENT-INSTALL.md template',
      '  --with-pr-triage          Include strict PR template + pr-triage.yml',
      '  --upgrade                 Upgrade vendored core scripts and GOV:START/END blocks',
      '  --dry-run                 Show planned operations without writing',
      '  --json                    Emit JSON summary',
    ].join('\n'));
    process.exit(0);
  }

  const splitCsv = (val) => (val ? val.split(',').map((s) => s.trim()).filter(Boolean) : null);
  const res = runBootstrap({
    target: getCliArg(argv, '--target') || process.cwd(),
    profile: getCliArg(argv, '--profile') || 'standard',
    lang: getCliArg(argv, '--lang') || 'en',
    stack: getCliArg(argv, '--stack') || 'auto',
    toolsDir: getCliArg(argv, '--tools-dir') || 'tools/gov',
    sourceRoots: splitCsv(getCliArg(argv, '--source-roots')),
    generatedPaths: splitCsv(getCliArg(argv, '--generated-paths')),
    uiPaths: splitCsv(getCliArg(argv, '--ui-paths')),
    zeroDep: hasCliFlag(argv, '--zero-dep'),
    withDecisions: hasCliFlag(argv, '--with-decisions') ? true : undefined,
    withFacts: hasCliFlag(argv, '--with-facts') ? true : undefined,
    withHandoff: hasCliFlag(argv, '--with-handoff') ? true : undefined,
    withAgentInstall: hasCliFlag(argv, '--with-agent-install'),
    withPrTriage: hasCliFlag(argv, '--with-pr-triage') ? true : undefined,
    upgrade: hasCliFlag(argv, '--upgrade'),
    dryRun: hasCliFlag(argv, '--dry-run'),
  });

  if (hasCliFlag(argv, '--json')) {
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  console.log(`bootstrap (${res.dryRun ? 'DRY RUN · ' : ''}${res.profile}, lang=${res.lang}, stack=${res.stack}) -> ${res.targetRoot}`);
  for (const op of res.operations) {
    console.log(`  [${op.action}] ${op.path}`);
  }
  console.log(`\nNext: git -C ${JSON.stringify(res.targetRoot)} config core.hooksPath .githooks && node ${res.toolsDir}/check-runner.mjs --fast`);
  console.log(`Attribution: ${res.toolsDir}/NOTICE and ${res.toolsDir}/LICENSE vendored (Apache-2.0). Optional README badge: ${KIT_REPO_URL}#attribution-and-optional-badge`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
