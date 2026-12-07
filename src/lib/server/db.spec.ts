import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TaskFlowStore } from './db.js';

describe('TaskFlowStore', () => {
	let tempDir: string;
	let store: TaskFlowStore;

	beforeEach(async () => {
		tempDir = await mkdtemp(path.join(os.tmpdir(), 'taskflow-test-'));
		store = new TaskFlowStore(path.join(tempDir, 'taskflow.json'));
	});

	afterEach(async () => {
		await rm(tempDir, { recursive: true, force: true });
	});

	it('seeds starter projects and tasks on first read', async () => {
		const data = await store.getAllData();
		expect(data.projects.length).toBeGreaterThanOrEqual(3);
		expect(data.tasks.length).toBeGreaterThanOrEqual(6);
	});

	it('creates, updates, and deletes tasks with persistence', async () => {
		const projects = await store.listProjects();
		const projectId = projects[0].id;

		const created = await store.createTask({
			title: 'Write unit tests',
			description: 'Verify JSON persistence',
			projectId,
			priority: 'high',
			status: 'todo',
			tags: ['Testing', ' backend ', 'testing']
		});

		expect(created.title).toBe('Write unit tests');
		expect(created.tags).toEqual(['testing', 'backend']);

		const updated = await store.updateTask(created.id, {
			status: 'done',
			priority: 'urgent'
		});
		expect(updated?.status).toBe('done');
		expect(updated?.priority).toBe('urgent');

		const deleted = await store.deleteTask(created.id);
		expect(deleted).toBe(true);

		const remaining = await store.listTasks();
		expect(remaining.some((t) => t.id === created.id)).toBe(false);
	});

	it('creates a project and cascades task removal on project delete', async () => {
		const project = await store.createProject({
			name: 'Q3 Roadmap',
			color: 'sky',
			description: 'Upcoming initiatives'
		});

		const task = await store.createTask({
			title: 'Plan Q3 milestones',
			projectId: project.id
		});

		const removed = await store.deleteProject(project.id);
		expect(removed).toBe(true);

		const data = await store.getAllData();
		expect(data.projects.some((p) => p.id === project.id)).toBe(false);
		expect(data.tasks.some((t) => t.id === task.id)).toBe(false);
	});
});
