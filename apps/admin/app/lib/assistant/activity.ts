/**
 * The chat's live status: what the assistant is doing while it works, in plain
 * words. The server sends `turn.activity` entries (steps and reasoning
 * summaries, never tool names); the client owns the timing and the
 * "Thinking" / "Completed" lifecycle.
 */

export type ActivityIcon = 'search' | 'lookup' | 'compare' | 'open';

export type ActivityEntry =
  | {kind: 'step'; id: string; icon: ActivityIcon; text: string; chip?: string; at: number}
  | {kind: 'thought'; id: string; title: string; text: string; at: number};

export interface AssistantActivity {
  startedAt: number;
  endedAt?: number;
  entries: ActivityEntry[];
}

const ICONS: readonly ActivityIcon[] = ['search', 'lookup', 'compare', 'open'];

function text(value: unknown, max: number): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined;
}

/** A `turn.activity` payload, or undefined when it isn't one we understand. */
export function parseActivity(
  data: Record<string, unknown>,
  at: number
): ActivityEntry | undefined {
  const id = text(data.id, 16);
  if (!id) return undefined;
  if (data.kind === 'step') {
    const label = text(data.text, 120);
    const icon = ICONS.find(item => item === data.icon) ?? 'lookup';
    if (!label) return undefined;
    const chip = text(data.chip, 60);
    return {kind: 'step', id, icon, text: label, ...(chip ? {chip} : {}), at};
  }
  if (data.kind === 'thought') {
    const title = text(data.title, 120);
    if (!title) return undefined;
    return {kind: 'thought', id, title, text: text(data.text, 1200) ?? '', at};
  }
  return undefined;
}

export function addActivity(activity: AssistantActivity, entry: ActivityEntry): AssistantActivity {
  if (activity.entries.some(item => item.id === entry.id)) return activity;
  return {...activity, entries: [...activity.entries, entry]};
}

/** `900` → `1s`, `53_000` → `53s`, `65_000` → `1m 5s`. */
export function formatDuration(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
}

export type ActivityGroup =
  | {kind: 'thought'; entry: Extract<ActivityEntry, {kind: 'thought'}>; ms: number}
  | {kind: 'steps'; id: string; entries: Extract<ActivityEntry, {kind: 'step'}>[]};

/**
 * Thoughts stand alone (timed until the next entry); runs of steps between
 * them become one group, the way a person would summarise the work.
 */
export function groupActivity(activity: AssistantActivity, now: number): ActivityGroup[] {
  const groups: ActivityGroup[] = [];
  const {entries} = activity;
  entries.forEach((entry, index) => {
    if (entry.kind === 'thought') {
      const next = entries[index + 1]?.at ?? activity.endedAt ?? now;
      groups.push({kind: 'thought', entry, ms: next - entry.at});
      return;
    }
    const last = groups.at(-1);
    if (last?.kind === 'steps') last.entries.push(entry);
    else groups.push({kind: 'steps', id: entry.id, entries: [entry]});
  });
  return groups;
}

const NOUNS: Record<ActivityIcon, [verb: string, one: string, many: string]> = {
  lookup: ['checked', 'source', 'sources'],
  compare: ['analysed', 'report', 'reports'],
  search: ['searched', 'list', 'lists'],
  open: ['prepared', 'link', 'links'],
};

/** "Checked 2 sources, searched 1 list" for a run of steps. */
export function summariseSteps(steps: readonly {icon: ActivityIcon}[]): string {
  const counts = new Map<ActivityIcon, number>();
  for (const {icon} of steps) counts.set(icon, (counts.get(icon) ?? 0) + 1);
  const parts = [...counts].map(([icon, count]) => {
    const [verb, one, many] = NOUNS[icon];
    return `${verb} ${count} ${count === 1 ? one : many}`;
  });
  const sentence = parts.join(', ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** The one line shown while the assistant works: its latest thought or step. */
export function currentLabel(activity: AssistantActivity): string {
  const last = activity.entries.at(-1);
  if (!last) return 'Thinking';
  if (last.kind === 'thought') return last.title;
  return last.chip ? `${last.text} · ${last.chip}` : last.text;
}

/** The collapsed line once the reply is done. */
export function doneLabel(activity: AssistantActivity, now: number): string {
  const end = activity.endedAt ?? activity.entries.at(-1)?.at ?? now;
  const took = formatDuration(end - activity.startedAt);
  const steps = activity.entries.filter(entry => entry.kind === 'step').length;
  if (steps === 0) return `Thought for ${took}`;
  return `Completed ${steps} ${steps === 1 ? 'step' : 'steps'} in ${took}`;
}
