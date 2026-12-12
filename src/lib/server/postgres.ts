import { randomUUID } from 'node:crypto';
import { getDatabase } from '@netlify/database';
import type {
	CreateProjectInput,
	CreateTaskInput,
	Project,
	ProjectColor,
	Task,
	TaskFlowData,
	TaskPriority,
	TaskStatus,
	UpdateTaskInput
} from '#lib/types.js';

interface ProjectRow {
	id: string;
	name: string;
	color: ProjectColor;
	description: string;
	created_at: Date | string;
}

interface TaskRow {
	id: string;
	title: string;
	description: string;
	status: TaskStatus;
	priority: TaskPriority;
	project_id: string;
	due_date: string | null;
	tags: string[] | null;
	sort_order: number;
	created_at: Date | string;
	updated_at: Date | string;
}

function toIsoString(value: Date | string): string {
	return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapProject(row: ProjectRow): Project {
	return {
		id: row.id,
		name: row.name,
		color: row.color,
		description: row.description,
		createdAt: toIsoString(row.created_at)
	};
}

function mapTask(row: TaskRow): Task {
	return {
		id: row.id,
		title: row.title,
		description: row.description,
		status: row.status,
		priority: row.priority,
		projectId: row.project_id,
		dueDate: row.due_date,
		tags: Array.isArray(row.tags) ? row.tags : [],
		order: Number(row.sort_order),
		createdAt: toIsoString(row.created_at),
		updatedAt: toIsoString(row.updated_at)
	};
}

function normalizeTags(tags: string[] | undefined): string[] {
	return (tags ?? [])
		.map((tag) => tag.trim().toLowerCase())
		.filter((tag, idx, arr) => tag.length > 0 && arr.indexOf(tag) === idx);
}

export class NetlifyPostgresStore {
	private get client() {
		return getDatabase();
	}

	async getAllData(): Promise<TaskFlowData> {
		const [projects, tasks] = await Promise.all([this.listProjects(), this.listTasks()]);
		return { projects, tasks };
	}

	async listProjects(): Promise<Project[]> {
		const rows = await this.client.sql<ProjectRow>`
			SELECT id, name, color, description, created_at
			FROM projects
			ORDER BY created_at ASC, id ASC
		`;
		return rows.map(mapProject);
	}

	async createProject(input: CreateProjectInput): Promise<Project> {
		const name = input.name.trim();
		if (!name) {
			throw new Error('Project name is required');
		}
		const id = `proj-${randomUUID().slice(0, 8)}`;
		const color: ProjectColor = input.color ?? 'indigo';
		const description = (input.description ?? '').trim();

		const [row] = await this.client.sql<ProjectRow>`
			INSERT INTO projects (id, name, color, description)
			VALUES (${id}, ${name}, ${color}, ${description})
			RETURNING id, name, color, description, created_at
		`;
		return mapProject(row);
	}

	async deleteProject(projectId: string): Promise<boolean> {
		const rows = await this.client.sql<{ id: string }>`
			DELETE FROM projects
			WHERE id = ${projectId}
			RETURNING id
		`;
		return rows.length > 0;
	}

	async listTasks(): Promise<Task[]> {
		const rows = await this.client.sql<TaskRow>`
			SELECT id, title, description, status, priority, project_id, due_date, tags, sort_order, created_at, updated_at
			FROM tasks
			ORDER BY sort_order ASC, created_at ASC
		`;
		return rows.map(mapTask);
	}

	async createTask(input: CreateTaskInput): Promise<Task> {
		const title = input.title.trim();
		if (!title) {
			throw new Error('Task title is required');
		}

		const projectRows = await this.client.sql<{ id: string }>`
			SELECT id FROM projects WHERE id = ${input.projectId}
		`;
		if (projectRows.length === 0) {
			throw new Error('Selected project does not exist');
		}

		const status: TaskStatus = input.status ?? 'todo';
		const priority: TaskPriority = input.priority ?? 'medium';
		const description = (input.description ?? '').trim();
		const dueDate = input.dueDate || null;
		const tags = normalizeTags(input.tags);

		const [countRow] = await this.client.sql<{ count: string | number }>`
			SELECT COUNT(*)::int AS count FROM tasks WHERE status = ${status}
		`;
		const order = Number(countRow?.count ?? 0);
		const id = `task-${randomUUID().slice(0, 8)}`;

		const [row] = await this.client.sql<TaskRow>`
			INSERT INTO tasks (id, title, description, status, priority, project_id, due_date, tags, sort_order)
			VALUES (${id}, ${title}, ${description}, ${status}, ${priority}, ${input.projectId}, ${dueDate}, ${tags}, ${order})
			RETURNING id, title, description, status, priority, project_id, due_date, tags, sort_order, created_at, updated_at
		`;
		return mapTask(row);
	}

	async updateTask(taskId: string, input: UpdateTaskInput): Promise<Task | null> {
		const [existing] = await this.client.sql<TaskRow>`
			SELECT id, title, description, status, priority, project_id, due_date, tags, sort_order, created_at, updated_at
			FROM tasks
			WHERE id = ${taskId}
		`;
		if (!existing) return null;

		if (input.projectId !== undefined) {
			const projectRows = await this.client.sql<{ id: string }>`
				SELECT id FROM projects WHERE id = ${input.projectId}
			`;
			if (projectRows.length === 0) {
				throw new Error('Selected project does not exist');
			}
		}

		if (input.title !== undefined && !input.title.trim()) {
			throw new Error('Task title cannot be empty');
		}

		const title = input.title !== undefined ? input.title.trim() : existing.title;
		const description =
			input.description !== undefined ? input.description.trim() : existing.description;
		const status = input.status ?? existing.status;
		const priority = input.priority ?? existing.priority;
		const projectId = input.projectId ?? existing.project_id;
		const dueDate = input.dueDate !== undefined ? input.dueDate || null : existing.due_date;
		const tags = input.tags !== undefined ? normalizeTags(input.tags) : (existing.tags ?? []);
		const order = input.order !== undefined ? input.order : Number(existing.sort_order);

		const [row] = await this.client.sql<TaskRow>`
			UPDATE tasks
			SET
				title = ${title},
				description = ${description},
				status = ${status},
				priority = ${priority},
				project_id = ${projectId},
				due_date = ${dueDate},
				tags = ${tags},
				sort_order = ${order},
				updated_at = NOW()
			WHERE id = ${taskId}
			RETURNING id, title, description, status, priority, project_id, due_date, tags, sort_order, created_at, updated_at
		`;
		return row ? mapTask(row) : null;
	}

	async deleteTask(taskId: string): Promise<boolean> {
		const rows = await this.client.sql<{ id: string }>`
			DELETE FROM tasks
			WHERE id = ${taskId}
			RETURNING id
		`;
		return rows.length > 0;
	}
}
