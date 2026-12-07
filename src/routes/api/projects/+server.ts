import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import { PROJECT_COLORS, type CreateProjectInput, type ProjectColor } from '#lib/types.js';
import type { RequestHandler } from './$types';

const VALID_COLORS = new Set<ProjectColor>(PROJECT_COLORS);

export const GET: RequestHandler = async () => {
	const projects = await db.listProjects();
	return json(projects);
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = (await request.json()) as Partial<CreateProjectInput>;
		if (typeof body.name !== 'string' || !body.name.trim()) {
			return json({ error: 'Project name is required' }, { status: 400 });
		}
		if (body.color !== undefined && !VALID_COLORS.has(body.color)) {
			return json({ error: 'Invalid project color' }, { status: 400 });
		}

		const created = await db.createProject({
			name: body.name,
			color: body.color,
			description: typeof body.description === 'string' ? body.description : ''
		});

		return json(created, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to create project';
		return json({ error: message }, { status: 400 });
	}
};
