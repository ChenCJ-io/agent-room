import type { Message } from '@agent-room/shared';

/** Quick filters shown as chips above the room transcript. */
export type ChatChip = 'all' | 'decisions' | 'todos' | 'results' | 'mentions';

export type ChatChipCounts = Record<Exclude<ChatChip, 'all'>, number>;

const TAG_BY_CHIP: Partial<Record<ChatChip, string>> = {
  decisions: '[DECISION]',
  todos: '[TODO]',
  results: '[RESULT]',
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** True when `text` contains `@viewerName` as a whole mention (case-insensitive). */
export function mentionsViewer(text: string, viewerName: string): boolean {
  const name = viewerName.trim();
  if (!name || !text) return false;
  const re = new RegExp(`(^|[^\\w@])@${escapeRegExp(name)}(?![\\w-])`, 'i');
  return re.test(text);
}

/** True when a message belongs under the given chip. System events only show under "All". */
export function messageMatchesChip(message: Message, chip: ChatChip, viewerName: string): boolean {
  if (chip === 'all') return true;
  if (message.type === 'sys') return false;
  if (chip === 'mentions') return message.name !== viewerName && mentionsViewer(message.text ?? '', viewerName);
  const tag = TAG_BY_CHIP[chip];
  return tag ? (message.text ?? '').toUpperCase().includes(tag) : false;
}

export function countChatChips(messages: readonly Message[], viewerName: string): ChatChipCounts {
  const counts: ChatChipCounts = { decisions: 0, todos: 0, results: 0, mentions: 0 };
  for (const m of messages) {
    for (const chip of Object.keys(counts) as Array<keyof ChatChipCounts>) {
      if (messageMatchesChip(m, chip, viewerName)) counts[chip] += 1;
    }
  }
  return counts;
}
