import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import type { TaskPriority, TaskStatus, UpdateTaskInput } from '#lib/types.js';
import type { RequestHandler } from './$types';

const VALID_STATUSES = new Set<TaskStatus>(['todo', 'in_progress', 'done']);
const VALID_PRIORITIES = new Set<TaskPriority>(['low', 'medium', 'high', 'urgent']);

export const PATCH: RequestHandler = async ({ params, request }) => {
	try {
		const body = (await request.json()) as Partial<UpdateTaskInput>;

		if (body.status !== undefined && !VALID_STATUSES.has(body.status)) {
			return json({ error: 'Invalid status' }, { status: 400 });
		}
		if (body.priority !== undefined && !VALID_PRIORITIES.has(body.priority)) {
			return json({ error: 'Invalid priority' }, { status: 400 });
		}

		const updated = await db.updateTask(params.id, {
			title: typeof body.title === 'string' ? body.title : undefined,
			description: typeof body.description === 'string' ? body.description : undefined,
			status: body.status,
			priority: body.priority,
			projectId: typeof body.projectId === 'string' ? body.projectId : undefined,
			dueDate: body.dueDate !== undefined ? body.dueDate : undefined,
			tags: Array.isArray(body.tags)
				? body.tags.filter((t): t is string => typeof t === 'string')
				: undefined,
			order: typeof body.order === 'number' ? body.order : undefined
		});

		if (!updated) {
			return json({ error: 'Task not found' }, { status: 404 });
		}

		return json(updated);
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to update task';
		return json({ error: message }, { status: 400 });
	}
};

export const DELETE: RequestHandler = async ({ params }) => {
	const deleted = await db.deleteTask(params.id);
	if (!deleted) {
		return json({ error: 'Task not found' }, { status: 404 });
	}
	return json({ deleted: true });
};
