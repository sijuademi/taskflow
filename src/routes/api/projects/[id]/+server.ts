import { json } from '@sveltejs/kit';
import { db } from '#lib/server/db.js';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async ({ params }) => {
	const deleted = await db.deleteProject(params.id);
	if (!deleted) {
		return json({ error: 'Project not found' }, { status: 404 });
	}
	return json({ deleted: true });
};
