<script lang="ts">
	import { TASK_STATUSES, type Project, type Task, type TaskStatus } from '#lib/types.js';
	import { formatDueDate, isOverdue, PRIORITY_STYLES, PROJECT_COLOR_STYLES } from '#lib/ui.js';

	type SortField = 'title' | 'priority' | 'status' | 'dueDate';

	interface Props {
		tasks: Task[];
		projectsById: Record<string, Project>;
		onEditTask: (task: Task) => void;
		onDeleteTask: (taskId: string) => Promise<void>;
		onMoveTask: (taskId: string, newStatus: TaskStatus) => Promise<void>;
	}

	let { tasks, projectsById, onEditTask, onDeleteTask, onMoveTask }: Props = $props();

	let sortField = $state<SortField>('priority');
	let sortAsc = $state(true);

	const STATUS_ORDER: Record<TaskStatus, number> = {
		todo: 0,
		in_progress: 1,
		done: 2
	};

	let sortedTasks = $derived.by(() => {
		const copy = [...tasks];
		copy.sort((a, b) => {
			let cmp = 0;
			if (sortField === 'title') {
				cmp = a.title.localeCompare(b.title);
			} else if (sortField === 'priority') {
				cmp = PRIORITY_STYLES[a.priority].rank - PRIORITY_STYLES[b.priority].rank;
			} else if (sortField === 'status') {
				cmp = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
			} else if (sortField === 'dueDate') {
				const aDate = a.dueDate ?? '9999-12-31';
				const bDate = b.dueDate ?? '9999-12-31';
				cmp = aDate.localeCompare(bDate);
			}
			return sortAsc ? cmp : -cmp;
		});
		return copy;
	});

	function toggleSort(field: SortField) {
		if (sortField === field) {
			sortAsc = !sortAsc;
		} else {
			sortField = field;
			sortAsc = true;
		}
	}

	function handleStatusChange(taskId: string, event: Event) {
		const target = event.currentTarget as HTMLSelectElement;
		void onMoveTask(taskId, target.value as TaskStatus);
	}
</script>

<div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
	{#if sortedTasks.length === 0}
		<div class="px-6 py-16 text-center">
			<p class="text-sm font-medium text-slate-600">No tasks match your current filters.</p>
			<p class="mt-1 text-xs text-slate-600">
				Try adjusting your search or create a new task to get started.
			</p>
		</div>
	{:else}
		<div class="overflow-x-auto">
			<table class="min-w-full divide-y divide-slate-200 text-left text-sm">
				<thead class="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
					<tr>
						<th scope="col" class="w-10 py-3 pr-2 pl-4">
							<span class="sr-only">Complete</span>
						</th>
						<th scope="col" class="px-3 py-3">
							<button
								type="button"
								onclick={() => toggleSort('title')}
								class="inline-flex items-center gap-1 hover:text-slate-900"
							>
								Task
								{#if sortField === 'title'}
									<span>{sortAsc ? '↑' : '↓'}</span>
								{/if}
							</button>
						</th>
						<th scope="col" class="px-3 py-3">Project</th>
						<th scope="col" class="px-3 py-3">
							<button
								type="button"
								onclick={() => toggleSort('status')}
								class="inline-flex items-center gap-1 hover:text-slate-900"
							>
								Status
								{#if sortField === 'status'}
									<span>{sortAsc ? '↑' : '↓'}</span>
								{/if}
							</button>
						</th>
						<th scope="col" class="px-3 py-3">
							<button
								type="button"
								onclick={() => toggleSort('priority')}
								class="inline-flex items-center gap-1 hover:text-slate-900"
							>
								Priority
								{#if sortField === 'priority'}
									<span>{sortAsc ? '↑' : '↓'}</span>
								{/if}
							</button>
						</th>
						<th scope="col" class="px-3 py-3">
							<button
								type="button"
								onclick={() => toggleSort('dueDate')}
								class="inline-flex items-center gap-1 hover:text-slate-900"
							>
								Due Date
								{#if sortField === 'dueDate'}
									<span>{sortAsc ? '↑' : '↓'}</span>
								{/if}
							</button>
						</th>
						<th scope="col" class="py-3 pr-4 pl-3 text-right">Actions</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-slate-100 bg-white">
					{#each sortedTasks as task (task.id)}
						{@const project = projectsById[task.projectId]}
						{@const priorityStyle = PRIORITY_STYLES[task.priority]}
						{@const overdue = isOverdue(task.dueDate, task.status)}
						<tr class="transition-colors hover:bg-slate-50/80">
							<td class="py-3.5 pr-2 pl-4 align-middle">
								<input
									type="checkbox"
									checked={task.status === 'done'}
									onchange={() =>
										void onMoveTask(task.id, task.status === 'done' ? 'todo' : 'done')}
									aria-label={`Mark ${task.title} as ${task.status === 'done' ? 'to do' : 'done'}`}
									class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
								/>
							</td>
							<td class="max-w-md px-3 py-3.5 align-middle">
								<button
									type="button"
									onclick={() => onEditTask(task)}
									class={[
										'text-left font-medium hover:text-indigo-600',
										task.status === 'done' ? 'text-slate-500 line-through' : 'text-slate-900'
									]}
								>
									{task.title}
								</button>
								{#if task.tags.length > 0}
									<div class="mt-1 flex flex-wrap gap-1">
										{#each task.tags as tag (tag)}
											<span class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">
												#{tag}
											</span>
										{/each}
									</div>
								{/if}
							</td>
							<td class="px-3 py-3.5 align-middle whitespace-nowrap">
								{#if project}
									<span
										class={[
											'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
											PROJECT_COLOR_STYLES[project.color].badge
										]}
									>
										<span
											class={['h-1.5 w-1.5 rounded-full', PROJECT_COLOR_STYLES[project.color].dot]}
										></span>
										{project.name}
									</span>
								{/if}
							</td>
							<td class="px-3 py-3.5 align-middle whitespace-nowrap">
								<select
									value={task.status}
									onchange={(e) => handleStatusChange(task.id, e)}
									aria-label={`Status for ${task.title}`}
									class="rounded-lg border-slate-200 bg-slate-50 py-1 pr-7 pl-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:ring-indigo-500"
								>
									{#each TASK_STATUSES as opt (opt.value)}
										<option value={opt.value}>{opt.label}</option>
									{/each}
								</select>
							</td>
							<td class="px-3 py-3.5 align-middle whitespace-nowrap">
								<span
									class={[
										'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset',
										priorityStyle.badge
									]}
								>
									{priorityStyle.label}
								</span>
							</td>
							<td
								class={[
									'px-3 py-3.5 align-middle text-xs font-medium whitespace-nowrap',
									overdue ? 'text-rose-600' : 'text-slate-600'
								]}
							>
								{overdue ? 'Overdue · ' : ''}{formatDueDate(task.dueDate)}
							</td>
							<td class="py-3.5 pr-4 pl-3 text-right align-middle whitespace-nowrap">
								<div class="inline-flex items-center gap-1">
									<button
										type="button"
										onclick={() => onEditTask(task)}
										class="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
									>
										Edit
									</button>
									<button
										type="button"
										onclick={() => void onDeleteTask(task.id)}
										class="rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
									>
										Delete
									</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
