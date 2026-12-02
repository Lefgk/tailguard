import type { CheckResult, Verdict } from '../core/types';

const c = (code: number) => (s: string) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s);
export const red = c(31);
export const yellow = c(33);
export const green = c(32);
export const gray = c(90);
export const bold = c(1);

export function verdictColor(v: Verdict): string {
  return v === 'BLOCK' ? red(bold(` ${v} `)) : v === 'WARN' ? yellow(bold(` ${v} `)) : green(bold(` ${v} `));
}

const ICON: Record<CheckResult['status'], string> = { pass: green('PASS'), warn: yellow('WARN'), block: red('BLOCK'), unknown: gray('UNKNOWN') };

export function printChecks(checks: CheckResult[]): void {
  for (const ch of checks) {
    console.log(`  ${ICON[ch.status].padEnd(16)} ${bold(ch.title)}${ch.subject ? gray(` (${ch.subject})`) : ''}: ${ch.display}`);
    console.log(`  ${' '.repeat(7)}${ch.detail}`);
    console.log(`  ${' '.repeat(7)}${gray(`threshold: ${ch.threshold}`)}`);
    for (const s of ch.sources) console.log(`  ${' '.repeat(7)}${gray(`↳ ${s.label}: ${s.url}`)}`);
  }
}

export function parseFlags(argv: string[]): { positional: string[]; flags: Record<string, string | boolean> } {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && ['policy', 'slippage', 'limit', 'interval', 'out'].includes(k)) flags[k] = argv[++i];
      else flags[k] = true;
    } else positional.push(a);
  }
  return { positional, flags };
}
