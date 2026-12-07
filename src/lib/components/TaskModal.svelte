<script lang="ts">
	import {
		TASK_PRIORITIES,
		TASK_STATUSES,
		type CreateTaskInput,
		type Project,
		type Task,
		type TaskPriority,
		type TaskStatus,
		type UpdateTaskInput
	} from '#lib/types.js';

	interface Props {
		projects: Project[];
		task: Task | null;
		defaultProjectId: string;
		defaultStatus: TaskStatus;
		onClose: () => void;
		onSave: (payload: {
			id?: string;
			create?: CreateTaskInput;
			update?: UpdateTaskInput;
		}) => Promise<void>;
	}

	let { projects, task, defaultProjectId, defaultStatus, onClose, onSave }: Props = $props();

	let title = $derived(task?.title ?? '');
	let description = $derived(task?.description ?? '');
	let projectId = $derived(task?.projectId ?? (defaultProjectId || projects[0]?.id || ''));
	let status = $derived<TaskStatus>(task?.status ?? defaultStatus);
	let priority = $derived<TaskPriority>(task?.priority ?? 'medium');
	let dueDate = $derived(task?.dueDate ?? '');
	let tagsInput = $derived(task?.tags.join(', ') ?? '');
	let saving = $state(false);
	let errorMessage = $state('');

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			onClose();
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		const trimmedTitle = title.trim();
		if (!trimmedTitle) {
			errorMessage = 'Please enter a task title.';
			return;
		}
		if (!projectId) {
			errorMessage = 'Please select a project.';
			return;
		}

		const tags = tagsInput
			.split(',')
			.map((t) => t.trim().toLowerCase())
			.filter(Boolean);

		saving = true;
		errorMessage = '';
		try {
			if (task) {
				await onSave({
					id: task.id,
					update: {
						title: trimmedTitle,
						description: description.trim(),
						projectId,
						status,
						priority,
						dueDate: dueDate || null,
						tags
					}
				});
			} else {
				await onSave({
					create: {
						title: trimmedTitle,
						description: description.trim(),
						projectId,
						status,
						priority,
						dueDate: dueDate || null,
						tags
					}
				});
			}
			onClose();
		} catch (error) {
			errorMessage = error instanceof Error ? error.message : 'Failed to save task.';
		} finally {
			saving = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
	role="dialog"
	aria-modal="true"
	aria-labelledby="task-modal-title"
>
	<div class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
		<div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
			<h2 id="task-modal-title" class="text-base font-semibold text-slate-900">
				{task ? 'Edit Task' : 'New Task'}
			</h2>
			<button
				type="button"
				onclick={onClose}
				class="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
				aria-label="Close modal"
			>
				✕
			</button>
		</div>

		<form onsubmit={handleSubmit} class="space-y-4 px-6 py-5">
			{#if errorMessage}
				<div
					class="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200"
				>
					{errorMessage}
				</div>
			{/if}

			<div>
				<label for="task-title" class="block text-xs font-semibold text-slate-700"> Title </label>
				<input
					id="task-title"
					type="text"
					bind:value={title}
					required
					placeholder="e.g., Ship v1 release notes"
					class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500"
				/>
			</div>

			<div>
				<label for="task-description" class="block text-xs font-semibold text-slate-700">
					Description
				</label>
				<textarea
					id="task-description"
					rows="3"
					bind:value={description}
					placeholder="Add details, links, or acceptance criteria..."
					class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500"
				></textarea>
			</div>

			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="task-project" class="block text-xs font-semibold text-slate-700">
						Project
					</label>
					<select
						id="task-project"
						bind:value={projectId}
						class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 focus:border-indigo-500 focus:ring-indigo-500"
					>
						{#each projects as project (project.id)}
							<option value={project.id}>{project.name}</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="task-status" class="block text-xs font-semibold text-slate-700">
						Status
					</label>
					<select
						id="task-status"
						bind:value={status}
						class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 focus:border-indigo-500 focus:ring-indigo-500"
					>
						{#each TASK_STATUSES as opt (opt.value)}
							<option value={opt.value}>{opt.label}</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="task-priority" class="block text-xs font-semibold text-slate-700">
						Priority
					</label>
					<select
						id="task-priority"
						bind:value={priority}
						class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 focus:border-indigo-500 focus:ring-indigo-500"
					>
						{#each TASK_PRIORITIES as opt (opt.value)}
							<option value={opt.value}>{opt.label}</option>
						{/each}
					</select>
				</div>

				<div>
					<label for="task-due-date" class="block text-xs font-semibold text-slate-700">
						Due Date
					</label>
					<input
						id="task-due-date"
						type="date"
						bind:value={dueDate}
						class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 focus:border-indigo-500 focus:ring-indigo-500"
					/>
				</div>
			</div>

			<div>
				<label for="task-tags" class="block text-xs font-semibold text-slate-700">
					Tags <span class="font-normal text-slate-600">(comma-separated)</span>
				</label>
				<input
					id="task-tags"
					type="text"
					bind:value={tagsInput}
					placeholder="frontend, urgent, q2"
					class="mt-1 w-full rounded-lg border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500"
				/>
			</div>

			<div class="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
				<button
					type="button"
					onclick={onClose}
					class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
				>
					Cancel
				</button>
				<button
					type="submit"
					disabled={saving}
					class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
				>
					{saving ? 'Saving...' : task ? 'Save Changes' : 'Create Task'}
				</button>
			</div>
		</form>
	</div>
</div>
