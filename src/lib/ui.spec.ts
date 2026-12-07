import { describe, expect, it } from 'vitest';
import { formatDueDate, isOverdue } from './ui.js';

describe('ui helpers', () => {
	it('detects overdue dates only for incomplete tasks', () => {
		expect(isOverdue('2020-01-01', 'todo')).toBe(true);
		expect(isOverdue('2020-01-01', 'in_progress')).toBe(true);
		expect(isOverdue('2020-01-01', 'done')).toBe(false);
		expect(isOverdue('2099-12-31', 'todo')).toBe(false);
		expect(isOverdue(null, 'todo')).toBe(false);
	});

	it('formats due dates cleanly', () => {
		expect(formatDueDate(null)).toBe('No due date');
		expect(formatDueDate('2026-05-15')).toContain('May');
		expect(formatDueDate('2026-05-15')).toContain('15');
	});
});
