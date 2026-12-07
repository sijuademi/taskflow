<script lang="ts">
	import { TASK_STATUSES, type Project, type Task, type TaskStatus } from '#lib/types.js';
	import {
		formatDueDate,
		isOverdue,
		PRIORITY_STYLES,
		PROJECT_COLOR_STYLES,
		STATUS_META
	} from '#lib/ui.js';

	interface Props {
		tasks: Task[];
		projectsById: Record<string, Project>;
		onEditTask: (task: Task) => void;
		onDeleteTask: (taskId: string) => Promise<void>;
		onMoveTask: (taskId: string, newStatus: TaskStatus) => Promise<void>;
		onAddTaskInColumn: (status: TaskStatus) => void;
	}

	let { tasks, projectsById, onEditTask, onDeleteTask, onMoveTask, onAddTaskInColumn }: Props =
		$props();

	let draggedTaskId = $state<string | null>(null);
	let dropTargetStatus = $state<TaskStatus | null>(null);

	let tasksByStatus = $derived.by(() => {
		const grouped: Record<TaskStatus, Task[]> = {
			todo: [],
			in_progress: [],
			done: []
		};
		for (const task of tasks) {
			grouped[task.status].push(task);
		}
		for (const status of ['todo', 'in_progress', 'done'] as const) {
			grouped[status].sort((a, b) => a.order - b.order);
		}
		return grouped;
	});

	function handleDragStart(event: DragEvent, taskId: string) {
		draggedTaskId = taskId;
		if (event.dataTransfer) {
			event.dataTransfer.effectAllowed = 'move';
			event.dataTransfer.setData('text/plain', taskId);
		}
	}

	function handleDragEnd() {
		draggedTaskId = null;
		dropTargetStatus = null;
	}

	function handleDragOver(event: DragEvent, status: TaskStatus) {
		event.preventDefault();
		if (event.dataTransfer) {
			event.dataTransfer.dropEffect = 'move';
		}
		dropTargetStatus = status;
	}

	function handleDragLeave(status: TaskStatus) {
		if (dropTargetStatus === status) {
			dropTargetStatus = null;
		}
	}

	async function handleDrop(event: DragEvent, status: TaskStatus) {
		event.preventDefault();
		const taskId = event.dataTransfer?.getData('text/plain') || draggedTaskId;
		draggedTaskId = null;
		dropTargetStatus = null;

		if (!taskId) return;
		const existing = tasks.find((t) => t.id === taskId);
		if (!existing || existing.status === status) return;
		await onMoveTask(taskId, status);
	}

	function getNextStatus(status: TaskStatus): TaskStatus | null {
		if (status === 'todo') return 'in_progress';
		if (status === 'in_progress') return 'done';
		return null;
	}

	function getPrevStatus(status: TaskStatus): TaskStatus | null {
		if (status === 'done') return 'in_progress';
		if (status === 'in_progress') return 'todo';
		return null;
	}
</script>

<div class="grid h-full grid-cols-1 gap-5 lg:grid-cols-3">
	{#each TASK_STATUSES as column (column.value)}
		{@const columnTasks = tasksByStatus[column.value]}
		{@const meta = STATUS_META[column.value]}
		{@const isDropTarget = dropTargetStatus === column.value}
		<section
			ondragover={(e) => handleDragOver(e, column.value)}
			ondragleave={() => handleDragLeave(column.value)}
			ondrop={(e) => void handleDrop(e, column.value)}
			aria-label={`${column.label} column`}
			class={[
				'flex min-h-96 flex-col rounded-2xl border p-3.5 transition-colors',
				meta.columnBg,
				isDropTarget ? 'border-indigo-400 ring-2 ring-indigo-200' : 'border-slate-200/80'
			]}
		>
			<div class="mb-3 flex items-center justify-between px-1">
				<div class="flex items-center gap-2">
					<span class={['h-2.5 w-2.5 rounded-full', meta.dot]}></span>
					<h2 class="text-sm font-semibold text-slate-800">{column.label}</h2>
					<span class={['rounded-full px-2 py-0.5 text-xs font-semibold', meta.pill]}>
						{columnTasks.length}
					</span>
				</div>
				<button
					type="button"
					onclick={() => onAddTaskInColumn(column.value)}
					class="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white hover:text-indigo-600 hover:shadow-2xs"
					title={`Add task to ${column.label}`}
				>
					+ Add
				</button>
			</div>

			<div class="flex flex-1 flex-col gap-3">
				{#if columnTasks.length === 0}
					<div
						class="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 px-4 py-10 text-center"
					>
						<p class="text-xs font-medium text-slate-600">No tasks in {column.label}</p>
						<button
							type="button"
							onclick={() => onAddTaskInColumn(column.value)}
							class="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
						>
							+ Create one
						</button>
					</div>
				{:else}
					{#each columnTasks as task (task.id)}
						{@const project = projectsById[task.projectId]}
						{@const priorityStyle = PRIORITY_STYLES[task.priority]}
						{@const overdue = isOverdue(task.dueDate, task.status)}
						{@const prevStatus = getPrevStatus(task.status)}
						{@const nextStatus = getNextStatus(task.status)}
						<article
							draggable="true"
							ondragstart={(e) => handleDragStart(e, task.id)}
							ondragend={handleDragEnd}
							class={[
								'group cursor-grab rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-slate-300 hover:shadow-sm active:cursor-grabbing',
								draggedTaskId === task.id && 'opacity-50'
							]}
						>
							<div class="mb-2 flex flex-wrap items-center justify-between gap-1.5">
								<div class="flex flex-wrap items-center gap-1.5">
									<span
										class={[
											'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
											priorityStyle.badge
										]}
									>
										{priorityStyle.label}
									</span>
									{#if project}
										<span
											class={[
												'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
												PROJECT_COLOR_STYLES[project.color].badge
											]}
										>
											<span
												class={[
													'h-1.5 w-1.5 rounded-full',
													PROJECT_COLOR_STYLES[project.color].dot
												]}
											></span>
											{project.name}
										</span>
									{/if}
								</div>

								<div
									class="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100"
								>
									<button
										type="button"
										onclick={() => onEditTask(task)}
										class="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
										aria-label={`Edit ${task.title}`}
										title="Edit task"
									>
										<svg
											class="h-3.5 w-3.5"
											viewBox="0 0 20 20"
											fill="currentColor"
											aria-hidden="true"
										>
											<path
												d="m5.433 13.917 1.262-3.155A4 4 0 0 1 7.58 9.42l6.92-6.918a2.121 2.121 0 0 1 3 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 0 1-.65-.65Z"
											/>
											<path
												d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0 0 10 3H4.75A2.75 2.75 0 0 0 2 5.75v9.5A2.75 2.75 0 0 0 4.75 18h9.5A2.75 2.75 0 0 0 17 15.25V10a.75.75 0 0 0-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5Z"
											/>
										</svg>
									</button>
									<button
										type="button"
										onclick={() => void onDeleteTask(task.id)}
										class="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
										aria-label={`Delete ${task.title}`}
										title="Delete task"
									>
										<svg
											class="h-3.5 w-3.5"
											viewBox="0 0 20 20"
											fill="currentColor"
											aria-hidden="true"
										>
											<path
												fill-rule="evenodd"
												d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z"
												clip-rule="evenodd"
											/>
										</svg>
									</button>
								</div>
							</div>

							<h3
								class={[
									'text-sm font-semibold text-slate-900',
									task.status === 'done' && 'text-slate-600 line-through'
								]}
							>
								<button
									type="button"
									onclick={() => onEditTask(task)}
									class="text-left hover:text-indigo-600"
								>
									{task.title}
								</button>
							</h3>

							{#if task.description}
								<p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
									{task.description}
								</p>
							{/if}

							{#if task.tags.length > 0}
								<div class="mt-3 flex flex-wrap gap-1">
									{#each task.tags as tag (tag)}
										<span
											class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
										>
											#{tag}
										</span>
									{/each}
								</div>
							{/if}

							<div
								class="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs"
							>
								<span class={['font-medium', overdue ? 'text-rose-700' : 'text-slate-600']}>
									{overdue ? 'Overdue · ' : ''}{formatDueDate(task.dueDate)}
								</span>

								<div class="flex items-center gap-1">
									{#if prevStatus}
										<button
											type="button"
											onclick={() => void onMoveTask(task.id, prevStatus)}
											class="rounded px-2 py-0.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
											title={`Move to ${STATUS_META[prevStatus].label}`}
											aria-label={`Move ${task.title} to ${STATUS_META[prevStatus].label}`}
										>
											←
										</button>
									{/if}
									{#if nextStatus}
										<button
											type="button"
											onclick={() => void onMoveTask(task.id, nextStatus)}
											class="rounded px-2 py-0.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
											title={`Move to ${STATUS_META[nextStatus].label}`}
											aria-label={`Move ${task.title} to ${STATUS_META[nextStatus].label}`}
										>
											→
										</button>
									{/if}
								</div>
							</div>
						</article>
					{/each}
				{/if}
			</div>
		</section>
	{/each}
</div>
