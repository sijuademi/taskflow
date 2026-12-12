import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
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
import { NetlifyPostgresStore } from './postgres.js';

export interface TaskFlowRepository {
	getAllData(): Promise<TaskFlowData>;
	listProjects(): Promise<Project[]>;
	createProject(input: CreateProjectInput): Promise<Project>;
	deleteProject(projectId: string): Promise<boolean>;
	listTasks(): Promise<Task[]>;
	createTask(input: CreateTaskInput): Promise<Task>;
	updateTask(taskId: string, input: UpdateTaskInput): Promise<Task | null>;
	deleteTask(taskId: string): Promise<boolean>;
}

function resolveDefaultDataPath(): string {
	if (process.env.TASKFLOW_DATA_PATH) {
		return path.resolve(process.env.TASKFLOW_DATA_PATH);
	}
	const isServerless =
		process.env.NETLIFY === 'true' ||
		Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
		Boolean(process.env.VERCEL);

	if (isServerless) {
		return path.join(os.tmpdir(), 'taskflow', 'taskflow.json');
	}
	return path.resolve(process.cwd(), 'data', 'taskflow.json');
}

const DEFAULT_DATA_PATH = resolveDefaultDataPath();

const READONLY_FS_CODES = new Set(['EROFS', 'EACCES', 'EPERM']);

function createSeedData(): TaskFlowData {
	const now = new Date();
	const isoNow = now.toISOString();
	const offsetDate = (days: number): string => {
		const d = new Date(now);
		d.setDate(d.getDate() + days);
		return d.toISOString().slice(0, 10);
	};

	const projects: Project[] = [
		{
			id: 'proj-launch',
			name: 'Product Launch',
			color: 'indigo',
			description: 'Go-to-market checklist and release coordination',
			createdAt: isoNow
		},
		{
			id: 'proj-eng',
			name: 'Engineering',
			color: 'emerald',
			description: 'Core platform architecture, APIs, and reliability',
			createdAt: isoNow
		},
		{
			id: 'proj-design',
			name: 'Design System',
			color: 'violet',
			description: 'Shared UI primitives, tokens, and accessibility',
			createdAt: isoNow
		}
	];

	const tasks: Task[] = [
		{
			id: 'task-1',
			title: 'Finalize onboarding flow copy',
			description: 'Review welcome screens, empty states, and tooltip microcopy with marketing.',
			status: 'todo',
			priority: 'high',
			projectId: 'proj-launch',
			dueDate: offsetDate(2),
			tags: ['copy', 'ux'],
			order: 0,
			createdAt: isoNow,
			updatedAt: isoNow
		},
		{
			id: 'task-2',
			title: 'Implement keyboard shortcuts for quick add',
			description: 'Allow pressing N to open the new task modal and Escape to dismiss.',
			status: 'in_progress',
			priority: 'medium',
			projectId: 'proj-eng',
			dueDate: offsetDate(4),
			tags: ['frontend', 'a11y'],
			order: 0,
			createdAt: isoNow,
			updatedAt: isoNow
		},
		{
			id: 'task-3',
			title: 'Audit color contrast on priority badges',
			description: 'Ensure all priority and project pill combinations meet WCAG AA contrast.',
			status: 'done',
			priority: 'low',
			projectId: 'proj-design',
			dueDate: offsetDate(-1),
			tags: ['a11y', 'tokens'],
			order: 0,
			createdAt: isoNow,
			updatedAt: isoNow
		},
		{
			id: 'task-4',
			title: 'Set up automated backup for local data store',
			description: 'Verify atomic writes and add corruption recovery for taskflow.json.',
			status: 'todo',
			priority: 'urgent',
			projectId: 'proj-eng',
			dueDate: offsetDate(1),
			tags: ['backend', 'reliability'],
			order: 1,
			createdAt: isoNow,
			updatedAt: isoNow
		},
		{
			id: 'task-5',
			title: 'Prepare launch changelog & demo video',
			description:
				'Record a 90-second walkthrough highlighting Kanban drag-and-drop and list view.',
			status: 'in_progress',
			priority: 'high',
			projectId: 'proj-launch',
			dueDate: offsetDate(3),
			tags: ['marketing', 'demo'],
			order: 1,
			createdAt: isoNow,
			updatedAt: isoNow
		},
		{
			id: 'task-6',
			title: 'Document modal focus trap behavior',
			description: 'Write guidelines for dialog focus management and ARIA attributes.',
			status: 'done',
			priority: 'medium',
			projectId: 'proj-design',
			dueDate: offsetDate(-2),
			tags: ['docs', 'a11y'],
			order: 1,
			createdAt: isoNow,
			updatedAt: isoNow
		}
	];

	return { projects, tasks };
}

export class TaskFlowStore {
	private readonly filePath: string;
	private queue: Promise<unknown> = Promise.resolve();
	private memoryFallback: TaskFlowData | null = null;

	constructor(filePath: string = DEFAULT_DATA_PATH) {
		this.filePath = filePath;
	}

	private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
		const next = this.queue.then(operation, operation);
		this.queue = next.then(
			() => undefined,
			() => undefined
		);
		return next;
	}

	private async readRaw(): Promise<TaskFlowData> {
		if (this.memoryFallback) {
			return structuredClone(this.memoryFallback);
		}
		try {
			const content = await readFile(this.filePath, 'utf-8');
			const parsed = JSON.parse(content) as TaskFlowData;
			if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.tasks)) {
				throw new Error('Invalid TaskFlow data structure');
			}
			return parsed;
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code;
			if (code === 'ENOENT' || (code !== undefined && READONLY_FS_CODES.has(code))) {
				const seed = createSeedData();
				await this.writeRaw(seed);
				return seed;
			}
			throw error;
		}
	}

	private async writeRaw(data: TaskFlowData): Promise<void> {
		if (this.memoryFallback) {
			this.memoryFallback = structuredClone(data);
			return;
		}
		try {
			const dir = path.dirname(this.filePath);
			await mkdir(dir, { recursive: true });
			const tempPath = `${this.filePath}.${randomUUID()}.tmp`;
			await writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
			await rename(tempPath, this.filePath);
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code;
			if (code !== undefined && READONLY_FS_CODES.has(code)) {
				this.memoryFallback = structuredClone(data);
				return;
			}
			throw error;
		}
	}

	async getAllData(): Promise<TaskFlowData> {
		return this.runExclusive(() => this.readRaw());
	}

	async listProjects(): Promise<Project[]> {
		const data = await this.getAllData();
		return data.projects;
	}

	async createProject(input: CreateProjectInput): Promise<Project> {
		return this.runExclusive(async () => {
			const data = await this.readRaw();
			const name = input.name.trim();
			if (!name) {
				throw new Error('Project name is required');
			}
			const color: ProjectColor = input.color ?? 'indigo';
			const project: Project = {
				id: `proj-${randomUUID().slice(0, 8)}`,
				name,
				color,
				description: (input.description ?? '').trim(),
				createdAt: new Date().toISOString()
			};
			data.projects.push(project);
			await this.writeRaw(data);
			return project;
		});
	}

	async deleteProject(projectId: string): Promise<boolean> {
		return this.runExclusive(async () => {
			const data = await this.readRaw();
			const exists = data.projects.some((p) => p.id === projectId);
			if (!exists) return false;
			data.projects = data.projects.filter((p) => p.id !== projectId);
			data.tasks = data.tasks.filter((t) => t.projectId !== projectId);
			await this.writeRaw(data);
			return true;
		});
	}

	async listTasks(): Promise<Task[]> {
		const data = await this.getAllData();
		return data.tasks;
	}

	async createTask(input: CreateTaskInput): Promise<Task> {
		return this.runExclusive(async () => {
			const data = await this.readRaw();
			const title = input.title.trim();
			if (!title) {
				throw new Error('Task title is required');
			}
			const projectExists = data.projects.some((p) => p.id === input.projectId);
			if (!projectExists) {
				throw new Error('Selected project does not exist');
			}
			const status: TaskStatus = input.status ?? 'todo';
			const priority: TaskPriority = input.priority ?? 'medium';
			const sameStatusCount = data.tasks.filter((t) => t.status === status).length;
			const now = new Date().toISOString();

			const task: Task = {
				id: `task-${randomUUID().slice(0, 8)}`,
				title,
				description: (input.description ?? '').trim(),
				status,
				priority,
				projectId: input.projectId,
				dueDate: input.dueDate || null,
				tags: (input.tags ?? [])
					.map((tag) => tag.trim().toLowerCase())
					.filter((tag, idx, arr) => tag.length > 0 && arr.indexOf(tag) === idx),
				order: sameStatusCount,
				createdAt: now,
				updatedAt: now
			};

			data.tasks.push(task);
			await this.writeRaw(data);
			return task;
		});
	}

	async updateTask(taskId: string, input: UpdateTaskInput): Promise<Task | null> {
		return this.runExclusive(async () => {
			const data = await this.readRaw();
			const index = data.tasks.findIndex((t) => t.id === taskId);
			if (index === -1) return null;

			const existing = data.tasks[index];
			if (input.projectId !== undefined) {
				const projectExists = data.projects.some((p) => p.id === input.projectId);
				if (!projectExists) {
					throw new Error('Selected project does not exist');
				}
			}
			if (input.title !== undefined && !input.title.trim()) {
				throw new Error('Task title cannot be empty');
			}

			const updated: Task = {
				...existing,
				title: input.title !== undefined ? input.title.trim() : existing.title,
				description:
					input.description !== undefined ? input.description.trim() : existing.description,
				status: input.status ?? existing.status,
				priority: input.priority ?? existing.priority,
				projectId: input.projectId ?? existing.projectId,
				dueDate: input.dueDate !== undefined ? input.dueDate || null : existing.dueDate,
				tags:
					input.tags !== undefined
						? input.tags
								.map((tag) => tag.trim().toLowerCase())
								.filter((tag, idx, arr) => tag.length > 0 && arr.indexOf(tag) === idx)
						: existing.tags,
				order: input.order !== undefined ? input.order : existing.order,
				updatedAt: new Date().toISOString()
			};

			data.tasks[index] = updated;
			await this.writeRaw(data);
			return updated;
		});
	}

	async deleteTask(taskId: string): Promise<boolean> {
		return this.runExclusive(async () => {
			const data = await this.readRaw();
			const before = data.tasks.length;
			data.tasks = data.tasks.filter((t) => t.id !== taskId);
			if (data.tasks.length === before) return false;
			await this.writeRaw(data);
			return true;
		});
	}
}

const fileStore = new TaskFlowStore();
const postgresStore = new NetlifyPostgresStore();

function getActiveStore(): TaskFlowRepository {
	return process.env.NETLIFY_DB_URL ? postgresStore : fileStore;
}

export const db: TaskFlowRepository = {
	getAllData: () => getActiveStore().getAllData(),
	listProjects: () => getActiveStore().listProjects(),
	createProject: (input) => getActiveStore().createProject(input),
	deleteProject: (projectId) => getActiveStore().deleteProject(projectId),
	listTasks: () => getActiveStore().listTasks(),
	createTask: (input) => getActiveStore().createTask(input),
	updateTask: (taskId, input) => getActiveStore().updateTask(taskId, input),
	deleteTask: (taskId) => getActiveStore().deleteTask(taskId)
};
