#!/usr/bin/env node
// example.mjs — Recipe 05: Real script parser check, doc-to-CLI flag parity, and isolated lifecycle runner.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Run real shell (`sh -n` / `bash -n`) or PowerShell AST parser when available on host. */
export function checkScriptParser(scriptPath, kind = 'sh') {
  if (!existsSync(scriptPath)) {
    return { ok: false, skipped: false, message: `missing script ${scriptPath}` };
  }
  if (kind === 'sh' || kind === 'bash' || kind === 'zsh') {
    const probe = spawnSync(kind, ['--version'], { encoding: 'utf8' });
    if (probe.status !== 0 && kind !== 'sh') {
      return { ok: true, skipped: true, message: `${kind} unavailable on ${process.platform}` };
    }
    const res = spawnSync(kind, ['-n', scriptPath], { encoding: 'utf8' });
    return {
      ok: res.status === 0,
      skipped: false,
      message: res.status === 0 ? `${kind} -n ok` : (res.stderr || '').trim(),
    };
  }
  if (kind === 'ps1') {
    const pwsh = ['pwsh', 'powershell'].find(
      (c) => spawnSync(c, ['-NoProfile', '-Command', '$PSVersionTable.PSVersion.Major'], { encoding: 'utf8' }).status === 0,
    );
    if (!pwsh) {
      return { ok: true, skipped: true, message: 'pwsh/powershell unavailable on runner' };
    }
    const cmd = [
      '$ErrorActionPreference = "Stop"',
      '$t = $null; $e = $null',
      `[System.Management.Automation.Language.Parser]::ParseFile('${scriptPath.replace(/'/g, "''")}', [ref]$t, [ref]$e) | Out-Null`,
      'if ($e -and $e.Count -gt 0) { $e | ForEach-Object { Write-Error $_.Message }; exit 1 }',
    ].join('; ');
    const res = spawnSync(pwsh, ['-NoProfile', '-NonInteractive', '-Command', cmd], { encoding: 'utf8' });
    return {
      ok: res.status === 0,
      skipped: false,
      message: res.status === 0 ? `${pwsh} AST parse ok` : (res.stderr || '').trim(),
    };
  }
  throw new Error(`Unsupported script kind: ${kind}`);
}

/** Verify every CLI flag listed in `expectedFlags` appears in both `docText` and `scriptText`. */
export function checkCliFlagParity({ docText, scriptText, expectedFlags = [] }) {
  const missingInDoc = expectedFlags.filter((f) => !docText.includes(f));
  const missingInScript = expectedFlags.filter((f) => !scriptText.includes(f));
  return {
    ok: missingInDoc.length === 0 && missingInScript.length === 0,
    missingInDoc,
    missingInScript,
  };
}

/**
 * Execute an isolated lifecycle callback `fn({ sandboxRoot })` in a temp directory
 * with `SKIP_SUPERVISOR=1` semantics, always cleaning up afterwards.
 */
export function withIsolatedSandbox(prefix, fn) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  try {
    return fn({ sandboxRoot: dir, env: { ...process.env, HOME: dir, SKIP_SUPERVISOR: '1' } });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('Recipe 05 exports checkScriptParser(), checkCliFlagParity(), and withIsolatedSandbox().');
}
