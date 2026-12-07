import type { ProjectColor, TaskPriority, TaskStatus } from '#lib/types.js';

export const PROJECT_COLOR_STYLES: Record<
	ProjectColor,
	{ dot: string; badge: string; ring: string }
> = {
	indigo: {
		dot: 'bg-indigo-500',
		badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
		ring: 'ring-indigo-500'
	},
	emerald: {
		dot: 'bg-emerald-500',
		badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
		ring: 'ring-emerald-500'
	},
	amber: {
		dot: 'bg-amber-500',
		badge: 'bg-amber-50 text-amber-800 ring-amber-200',
		ring: 'ring-amber-500'
	},
	rose: {
		dot: 'bg-rose-500',
		badge: 'bg-rose-50 text-rose-700 ring-rose-200',
		ring: 'ring-rose-500'
	},
	sky: {
		dot: 'bg-sky-500',
		badge: 'bg-sky-50 text-sky-700 ring-sky-200',
		ring: 'ring-sky-500'
	},
	violet: {
		dot: 'bg-violet-500',
		badge: 'bg-violet-50 text-violet-700 ring-violet-200',
		ring: 'ring-violet-500'
	}
};

export const PRIORITY_STYLES: Record<TaskPriority, { label: string; badge: string; rank: number }> =
	{
		urgent: {
			label: 'Urgent',
			badge: 'bg-rose-100 text-rose-800 ring-rose-200',
			rank: 0
		},
		high: {
			label: 'High',
			badge: 'bg-amber-100 text-amber-800 ring-amber-200',
			rank: 1
		},
		medium: {
			label: 'Medium',
			badge: 'bg-sky-100 text-sky-800 ring-sky-200',
			rank: 2
		},
		low: {
			label: 'Low',
			badge: 'bg-slate-100 text-slate-700 ring-slate-200',
			rank: 3
		}
	};

export const STATUS_META: Record<
	TaskStatus,
	{ label: string; dot: string; columnBg: string; pill: string }
> = {
	todo: {
		label: 'To Do',
		dot: 'bg-slate-400',
		columnBg: 'bg-slate-50/90',
		pill: 'bg-slate-100 text-slate-700'
	},
	in_progress: {
		label: 'In Progress',
		dot: 'bg-indigo-500',
		columnBg: 'bg-indigo-50/40',
		pill: 'bg-indigo-100 text-indigo-700'
	},
	done: {
		label: 'Done',
		dot: 'bg-emerald-500',
		columnBg: 'bg-emerald-50/40',
		pill: 'bg-emerald-100 text-emerald-700'
	}
};

export function isOverdue(dueDate: string | null, status: TaskStatus): boolean {
	if (!dueDate || status === 'done') return false;
	const today = new Date().toISOString().slice(0, 10);
	return dueDate < today;
}

export function formatDueDate(dueDate: string | null): string {
	if (!dueDate) return 'No due date';
	const [year, month, day] = dueDate.split('-').map(Number);
	if (!year || !month || !day) return dueDate;
	const date = new Date(year, month - 1, day);
	return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
