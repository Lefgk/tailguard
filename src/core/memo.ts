import type { CheckResult, DataTier, Source, Verdict } from './types';
import type { VerdictResult } from './verdict';

const ICON: Record<CheckResult['status'], string> = { pass: '✅', warn: '⚠️', block: '⛔', unknown: '❔' };

const md = (s: string) => s.replace(/([\[\]])/g, '\\$1');

function srcLinks(sources: Source[]): string {
  const seen = new Set<string>();
  return sources
    .filter((s) => (seen.has(s.url + s.label) ? false : (seen.add(s.url + s.label), true)))
    .map((s) => `[${md(s.label)}](${s.url})`)
    .join(' · ');
}

/**
 * Deterministic memo: every value is printed next to the link of the API call / RPC account it came from.
 * No LLM, no invented numbers — text is assembled only from check results.
 */
export function buildMemo(opts: { headline: string; verdict: VerdictResult; checks: CheckResult[]; tier: DataTier; generatedAt: string }): string {
  const { verdict, checks } = opts;
  const lines: string[] = [];
  lines.push(`**${verdict.verdict}** — ${opts.headline}`);
  lines.push('');
  if (verdict.reasons.length) {
    lines.push(verdict.verdict === 'BLOCK' ? '**Why it is blocked:**' : '**Why it needs a second look:**');
    for (const r of verdict.reasons) lines.push(`- ${ICON[r.status]} ${r.title}${r.subject ? ` (${r.subject})` : ''}: ${r.detail}`);
    lines.push('');
  } else {
    lines.push('No check raised a warning under the active policy.');
    lines.push('');
  }
  lines.push('**All checks:**');
  for (const c of checks) {
    const first = c.sources[0];
    const val = first ? `[${md(c.display)}](${first.url})` : c.display;
    lines.push(`- ${ICON[c.status]} **${c.title}**${c.subject ? ` (${c.subject})` : ''}: ${val} — ${c.detail}${c.sources.length ? ` _Sources:_ ${srcLinks(c.sources)}` : ''}`);
  }
  lines.push('');
  lines.push(
    `_Data: ${opts.tier.label}; Solana RPC ${opts.tier.rpc}; Jupiter quote API. Generated ${opts.generatedAt}. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._`,
  );
  return lines.join('\n');
}

export function oneLine(verdict: Verdict, reasons: VerdictResult['reasons']): string {
  if (!reasons.length) return `${verdict}: all checks passed under the active policy.`;
  return `${verdict}: ${reasons
    .slice(0, 3)
    .map((r) => `${r.title}${r.subject ? ` (${r.subject})` : ''} ${r.status}`)
    .join('; ')}`;
}
