import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import type { CreateTaskInput, TaskPriority, TaskStatus } from '#lib/types.js';
import type { RequestHandler } from './$types';

const VALID_STATUSES = new Set<TaskStatus>(['todo', 'in_progress', 'done']);
const VALID_PRIORITIES = new Set<TaskPriority>(['low', 'medium', 'high', 'urgent']);

export const GET: RequestHandler = async () => {
	const tasks = await db.listTasks();
	return json(tasks);
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = (await request.json()) as Partial<CreateTaskInput>;

		if (typeof body.title !== 'string' || !body.title.trim()) {
			return json({ error: 'Task title is required' }, { status: 400 });
		}
		if (typeof body.projectId !== 'string' || !body.projectId.trim()) {
			return json({ error: 'Project is required' }, { status: 400 });
		}
		if (body.status !== undefined && !VALID_STATUSES.has(body.status)) {
			return json({ error: 'Invalid status' }, { status: 400 });
		}
		if (body.priority !== undefined && !VALID_PRIORITIES.has(body.priority)) {
			return json({ error: 'Invalid priority' }, { status: 400 });
		}

		const created = await db.createTask({
			title: body.title,
			description: typeof body.description === 'string' ? body.description : '',
			status: body.status,
			priority: body.priority,
			projectId: body.projectId,
			dueDate: typeof body.dueDate === 'string' ? body.dueDate : null,
			tags: Array.isArray(body.tags)
				? body.tags.filter((t): t is string => typeof t === 'string')
				: []
		});

		return json(created, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to create task';
		return json({ error: message }, { status: 400 });
	}
};
