export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type ProjectColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet';

export interface Project {
	id: string;
	name: string;
	color: ProjectColor;
	description: string;
	createdAt: string;
}

export interface Task {
	id: string;
	title: string;
	description: string;
	status: TaskStatus;
	priority: TaskPriority;
	projectId: string;
	dueDate: string | null;
	tags: string[];
	order: number;
	createdAt: string;
	updatedAt: string;
}

export interface TaskFlowData {
	projects: Project[];
	tasks: Task[];
}

export interface CreateTaskInput {
	title: string;
	description?: string;
	status?: TaskStatus;
	priority?: TaskPriority;
	projectId: string;
	dueDate?: string | null;
	tags?: string[];
}

export interface UpdateTaskInput {
	title?: string;
	description?: string;
	status?: TaskStatus;
	priority?: TaskPriority;
	projectId?: string;
	dueDate?: string | null;
	tags?: string[];
	order?: number;
}

export interface CreateProjectInput {
	name: string;
	color?: ProjectColor;
	description?: string;
}

export const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
	{ value: 'todo', label: 'To Do' },
	{ value: 'in_progress', label: 'In Progress' },
	{ value: 'done', label: 'Done' }
];

export const TASK_PRIORITIES: { value: TaskPriority; label: string }[] = [
	{ value: 'urgent', label: 'Urgent' },
	{ value: 'high', label: 'High' },
	{ value: 'medium', label: 'Medium' },
	{ value: 'low', label: 'Low' }
];

export const PROJECT_COLORS: ProjectColor[] = [
	'indigo',
	'emerald',
	'amber',
	'rose',
	'sky',
	'violet'
];
