<script lang="ts">
	import KanbanBoard from '#lib/components/KanbanBoard.svelte';
	import Sidebar from '#lib/components/Sidebar.svelte';
	import TaskListView from '#lib/components/TaskListView.svelte';
	import TaskModal from '#lib/components/TaskModal.svelte';
	import {
		TASK_PRIORITIES,
		TASK_STATUSES,
		type CreateProjectInput,
		type CreateTaskInput,
		type Project,
		type Task,
		type TaskPriority,
		type TaskStatus,
		type UpdateTaskInput
	} from '#lib/types.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let projects = $derived<Project[]>(data.projects);
	let tasks = $derived<Task[]>(data.tasks);

	let selectedProjectId = $state<string | null>(null);
	let viewMode = $state<'board' | 'list'>('board');
	let searchQuery = $state('');
	let priorityFilter = $state<TaskPriority | 'all'>('all');
	let statusFilter = $state<TaskStatus | 'all'>('all');
	let errorBanner = $state<string | null>(null);
	let mobileMenuOpen = $state(false);

	let modalOpen = $state(false);
	let editingTask = $state<Task | null>(null);
	let defaultModalStatus = $state<TaskStatus>('todo');

	let projectsById = $derived.by(() => {
		const map: Record<string, Project> = {};
		for (const project of projects) {
			map[project.id] = project;
		}
		return map;
	});

	let selectedProject = $derived(
		selectedProjectId ? (projectsById[selectedProjectId] ?? null) : null
	);

	let filteredTasks = $derived.by(() => {
		const query = searchQuery.trim().toLowerCase();
		return tasks.filter((task) => {
			if (selectedProjectId && task.projectId !== selectedProjectId) {
				return false;
			}
			if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
				return false;
			}
			if (statusFilter !== 'all' && task.status !== statusFilter) {
				return false;
			}
			if (query) {
				const matchesTitle = task.title.toLowerCase().includes(query);
				const matchesDesc = task.description.toLowerCase().includes(query);
				const matchesTags = task.tags.some((tag) => tag.toLowerCase().includes(query));
				if (!matchesTitle && !matchesDesc && !matchesTags) {
					return false;
				}
			}
			return true;
		});
	});

	let hasActiveFilters = $derived(
		searchQuery.trim().length > 0 || priorityFilter !== 'all' || statusFilter !== 'all'
	);

	function openCreateModal(status: TaskStatus = 'todo') {
		editingTask = null;
		defaultModalStatus = status;
		modalOpen = true;
	}

	function openEditModal(task: Task) {
		editingTask = task;
		defaultModalStatus = task.status;
		modalOpen = true;
	}

	function closeModal() {
		modalOpen = false;
		editingTask = null;
	}

	function clearFilters() {
		searchQuery = '';
		priorityFilter = 'all';
		statusFilter = 'all';
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (modalOpen || event.metaKey || event.ctrlKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		const tagName = target?.tagName;
		if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return;
		if (event.key.toLowerCase() === 'n') {
			event.preventDefault();
			openCreateModal('todo');
		}
	}

	async function handleSaveTask(payload: {
		id?: string;
		create?: CreateTaskInput;
		update?: UpdateTaskInput;
	}) {
		errorBanner = null;
		if (payload.id && payload.update) {
			const res = await fetch(`/api/tasks/${payload.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload.update)
			});
			if (!res.ok) {
				const err = (await res.json().catch(() => ({}))) as { error?: string };
				throw new Error(err.error ?? 'Failed to update task');
			}
			const updated = (await res.json()) as Task;
			tasks = tasks.map((t) => (t.id === updated.id ? updated : t));
		} else if (payload.create) {
			const res = await fetch('/api/tasks', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload.create)
			});
			if (!res.ok) {
				const err = (await res.json().catch(() => ({}))) as { error?: string };
				throw new Error(err.error ?? 'Failed to create task');
			}
			const created = (await res.json()) as Task;
			tasks = [...tasks, created];
		}
	}

	async function handleMoveTask(taskId: string, newStatus: TaskStatus) {
		errorBanner = null;
		const previous = tasks;
		tasks = tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t));

		try {
			const res = await fetch(`/api/tasks/${taskId}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ status: newStatus })
			});
			if (!res.ok) {
				throw new Error('Failed to update task status');
			}
			const updated = (await res.json()) as Task;
			tasks = tasks.map((t) => (t.id === updated.id ? updated : t));
		} catch (error) {
			tasks = previous;
			errorBanner = error instanceof Error ? error.message : 'Failed to move task';
		}
	}

	async function handleDeleteTask(taskId: string) {
		errorBanner = null;
		const previous = tasks;
		tasks = tasks.filter((t) => t.id !== taskId);

		try {
			const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
			if (!res.ok) {
				throw new Error('Failed to delete task');
			}
		} catch (error) {
			tasks = previous;
			errorBanner = error instanceof Error ? error.message : 'Failed to delete task';
		}
	}

	async function handleCreateProject(input: CreateProjectInput) {
		errorBanner = null;
		const res = await fetch('/api/projects', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(input)
		});
		if (!res.ok) {
			const err = (await res.json().catch(() => ({}))) as { error?: string };
			errorBanner = err.error ?? 'Failed to create project';
			return;
		}
		const created = (await res.json()) as Project;
		projects = [...projects, created];
		selectedProjectId = created.id;
	}

	async function handleDeleteProject(projectId: string) {
		errorBanner = null;
		const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
		if (!res.ok) {
			errorBanner = 'Failed to delete project';
			return;
		}
		projects = projects.filter((p) => p.id !== projectId);
		tasks = tasks.filter((t) => t.projectId !== projectId);
		if (selectedProjectId === projectId) {
			selectedProjectId = null;
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="flex h-screen overflow-hidden bg-slate-100/70 text-slate-900">
	<!-- Desktop Sidebar -->
	<div class="hidden md:block">
		<Sidebar
			{projects}
			{tasks}
			{selectedProjectId}
			onSelectProject={(id: string | null) => {
				selectedProjectId = id;
			}}
			onCreateProject={handleCreateProject}
			onDeleteProject={handleDeleteProject}
		/>
	</div>

	<!-- Mobile Sidebar Drawer -->
	{#if mobileMenuOpen}
		<div class="fixed inset-0 z-40 flex md:hidden">
			<div class="relative z-10 h-full">
				<Sidebar
					{projects}
					{tasks}
					{selectedProjectId}
					onSelectProject={(id: string | null) => {
						selectedProjectId = id;
						mobileMenuOpen = false;
					}}
					onCreateProject={handleCreateProject}
					onDeleteProject={handleDeleteProject}
				/>
			</div>
			<button
				type="button"
				aria-label="Close sidebar"
				onclick={() => (mobileMenuOpen = false)}
				class="flex-1 bg-slate-900/40"
			></button>
		</div>
	{/if}

	<!-- Main Workspace -->
	<div class="flex min-w-0 flex-1 flex-col overflow-hidden">
		<header class="border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex items-center gap-3">
					<button
						type="button"
						onclick={() => (mobileMenuOpen = true)}
						class="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 md:hidden"
						aria-label="Open projects menu"
					>
						<svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
							<path
								fill-rule="evenodd"
								d="M2 4.75A.75.75 0 0 1 2.75 4h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.75ZM2 10a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 10Zm0 5.25a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1-.75-.75Z"
								clip-rule="evenodd"
							/>
						</svg>
					</button>
					<div>
						<h1 class="text-lg font-bold tracking-tight text-slate-900">
							{selectedProject ? selectedProject.name : 'All Tasks'}
						</h1>
						<p class="text-xs text-slate-600">
							{selectedProject?.description ||
								`Showing ${filteredTasks.length} of ${tasks.length} tasks`}
						</p>
					</div>
				</div>

				<div class="flex items-center gap-2.5">
					<div
						class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
						role="group"
						aria-label="View mode"
					>
						<button
							type="button"
							onclick={() => (viewMode = 'board')}
							class={[
								'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
								viewMode === 'board'
									? 'bg-white text-slate-900 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900'
							]}
						>
							Board
						</button>
						<button
							type="button"
							onclick={() => (viewMode = 'list')}
							class={[
								'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
								viewMode === 'list'
									? 'bg-white text-slate-900 shadow-2xs'
									: 'text-slate-600 hover:text-slate-900'
							]}
						>
							List
						</button>
					</div>

					<button
						type="button"
						onclick={() => openCreateModal('todo')}
						class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
					>
						<span>+ New Task</span>
						<kbd
							class="hidden rounded bg-indigo-800 px-1.5 py-0.5 font-mono text-[10px] text-white sm:inline"
						>
							N
						</kbd>
					</button>
				</div>
			</div>

			<!-- Filter Bar -->
			<div class="mt-4 flex flex-wrap items-center gap-2.5">
				<div class="relative min-w-52 flex-1 sm:max-w-xs">
					<label for="task-search" class="sr-only">Search tasks</label>
					<input
						id="task-search"
						type="search"
						bind:value={searchQuery}
						placeholder="Search tasks, tags..."
						class="w-full rounded-lg border-slate-300 bg-slate-50 py-1.5 pr-3 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-indigo-500"
					/>
				</div>

				<div>
					<label for="priority-filter" class="sr-only">Filter by priority</label>
					<select
						id="priority-filter"
						bind:value={priorityFilter}
						class="rounded-lg border-slate-300 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-indigo-500"
					>
						<option value="all">All Priorities</option>
						{#each TASK_PRIORITIES as opt (opt.value)}
							<option value={opt.value}>{opt.label}</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="status-filter" class="sr-only">Filter by status</label>
					<select
						id="status-filter"
						bind:value={statusFilter}
						class="rounded-lg border-slate-300 bg-white py-1.5 pr-8 pl-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-indigo-500"
					>
						<option value="all">All Statuses</option>
						{#each TASK_STATUSES as opt (opt.value)}
							<option value={opt.value}>{opt.label}</option>
						{/each}
					</select>
				</div>

				{#if hasActiveFilters}
					<button
						type="button"
						onclick={clearFilters}
						class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
					>
						Clear filters
					</button>
				{/if}
			</div>
		</header>

		{#if errorBanner}
			<div
				class="mx-4 mt-4 flex items-center justify-between rounded-lg bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200 sm:mx-6"
				role="alert"
			>
				<span>{errorBanner}</span>
				<button
					type="button"
					onclick={() => (errorBanner = null)}
					class="ml-4 text-rose-500 hover:text-rose-700"
					aria-label="Dismiss error"
				>
					✕
				</button>
			</div>
		{/if}

		<main class="flex-1 overflow-y-auto p-4 sm:p-6">
			{#if viewMode === 'board'}
				<KanbanBoard
					tasks={filteredTasks}
					{projectsById}
					onEditTask={openEditModal}
					onDeleteTask={handleDeleteTask}
					onMoveTask={handleMoveTask}
					onAddTaskInColumn={openCreateModal}
				/>
			{:else}
				<TaskListView
					tasks={filteredTasks}
					{projectsById}
					onEditTask={openEditModal}
					onDeleteTask={handleDeleteTask}
					onMoveTask={handleMoveTask}
				/>
			{/if}
		</main>
	</div>
</div>

{#if modalOpen}
	<TaskModal
		{projects}
		task={editingTask}
		defaultProjectId={selectedProjectId ?? projects[0]?.id ?? ''}
		defaultStatus={defaultModalStatus}
		onClose={closeModal}
		onSave={handleSaveTask}
	/>
{/if}
