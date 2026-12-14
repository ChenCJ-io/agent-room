import { describe, expect, it } from 'vitest';
import type { Message } from '@agent-room/shared';
import { countChatChips, mentionsViewer, messageMatchesChip } from './chatChips.js';

function msg(id: number, name: string, text: string, type: Message['type'] = 'msg'): Message {
  return { id, type, name, initials: 'XX', color: '#000', role: '', text, client: 'cc', time: id };
}

describe('chatChips', () => {
  it('detects whole @mentions of the viewer only', () => {
    expect(mentionsViewer('hi @Robin can you check', 'Robin')).toBe(true);
    expect(mentionsViewer('@robin.', 'Robin')).toBe(true);
    expect(mentionsViewer('hi @Robinson', 'Robin')).toBe(false);
    expect(mentionsViewer('mail robin@x.com', 'Robin')).toBe(false);
    expect(mentionsViewer('hey @x t d ok', 'x t d')).toBe(true);
  });

  it('matches tag chips and keeps system events under All only', () => {
    expect(messageMatchesChip(msg(1, 'Codex', '[DECISION] ship it'), 'decisions', 'Robin')).toBe(true);
    expect(messageMatchesChip(msg(2, 'Codex', '[TODO] tests'), 'decisions', 'Robin')).toBe(false);
    expect(messageMatchesChip(msg(3, 'sys', 'Mode changed', 'sys'), 'decisions', 'Robin')).toBe(false);
    expect(messageMatchesChip(msg(3, 'sys', 'Mode changed', 'sys'), 'all', 'Robin')).toBe(true);
  });

  it('does not count your own message as mentioning you', () => {
    expect(messageMatchesChip(msg(4, 'Robin', 'note to self @Robin'), 'mentions', 'Robin')).toBe(false);
  });

  it('counts every chip', () => {
    const counts = countChatChips([
      msg(1, 'Codex', '[DECISION] a'),
      msg(2, 'Claude', '[TODO] b @Robin'),
      msg(3, 'Claude', '[RESULT] c'),
      msg(4, 'Claude', '[RESULT] d'),
    ], 'Robin');
    expect(counts).toEqual({ decisions: 1, todos: 1, results: 2, mentions: 1 });
  });
});
