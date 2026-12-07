<script lang="ts">
	import {
		PROJECT_COLORS,
		type CreateProjectInput,
		type Project,
		type ProjectColor,
		type Task
	} from '#lib/types.js';
	import { PROJECT_COLOR_STYLES } from '#lib/ui.js';

	interface Props {
		projects: Project[];
		tasks: Task[];
		selectedProjectId: string | null;
		onSelectProject: (projectId: string | null) => void;
		onCreateProject: (input: CreateProjectInput) => Promise<void>;
		onDeleteProject: (projectId: string) => Promise<void>;
	}

	let {
		projects,
		tasks,
		selectedProjectId,
		onSelectProject,
		onCreateProject,
		onDeleteProject
	}: Props = $props();

	let showNewProject = $state(false);
	let newName = $state('');
	let newDescription = $state('');
	let newColor = $state<ProjectColor>('indigo');
	let creating = $state(false);

	let taskCountsByProject = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const task of tasks) {
			counts[task.projectId] = (counts[task.projectId] ?? 0) + 1;
		}
		return counts;
	});

	let completedCount = $derived(tasks.filter((t) => t.status === 'done').length);
	let completionPercent = $derived(
		tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0
	);

	async function handleCreateSubmit(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = newName.trim();
		if (!trimmed || creating) return;

		creating = true;
		try {
			await onCreateProject({
				name: trimmed,
				color: newColor,
				description: newDescription.trim()
			});
			newName = '';
			newDescription = '';
			newColor = 'indigo';
			showNewProject = false;
		} finally {
			creating = false;
		}
	}
</script>

<aside class="flex h-full w-68 shrink-0 flex-col border-r border-slate-200 bg-white">
	<div class="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
		<div
			class="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-xs"
		>
			TF
		</div>
		<div>
			<p class="text-base font-bold tracking-tight text-slate-900">TaskFlow</p>
			<p class="text-xs text-slate-600">Workspace</p>
		</div>
	</div>

	<nav class="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Workspace navigation">
		<div>
			<button
				type="button"
				onclick={() => onSelectProject(null)}
				class={[
					'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors',
					selectedProjectId === null
						? 'bg-indigo-50 text-indigo-700'
						: 'text-slate-700 hover:bg-slate-100'
				]}
			>
				<span class="flex items-center gap-2.5">
					<span class="h-2 w-2 rounded-full bg-slate-400"></span>
					All Tasks
				</span>
				<span
					class={[
						'rounded-full px-2 py-0.5 text-xs font-semibold',
						selectedProjectId === null
							? 'bg-indigo-100 text-indigo-700'
							: 'bg-slate-100 text-slate-600'
					]}
				>
					{tasks.length}
				</span>
			</button>
		</div>

		<div>
			<div class="mb-2 flex items-center justify-between px-3">
				<span class="text-xs font-semibold tracking-wider text-slate-600 uppercase">
					Projects
				</span>
				<button
					type="button"
					onclick={() => (showNewProject = !showNewProject)}
					class="rounded px-1.5 py-0.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
					aria-expanded={showNewProject}
				>
					{showNewProject ? 'Cancel' : '+ New'}
				</button>
			</div>

			{#if showNewProject}
				<form
					onsubmit={handleCreateSubmit}
					class="mb-3 space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3"
				>
					<div>
						<label for="new-project-name" class="sr-only">Project name</label>
						<input
							id="new-project-name"
							type="text"
							bind:value={newName}
							placeholder="Project name..."
							required
							class="w-full rounded-md border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500"
						/>
					</div>
					<div>
						<label for="new-project-desc" class="sr-only">Description</label>
						<input
							id="new-project-desc"
							type="text"
							bind:value={newDescription}
							placeholder="Short description (optional)"
							class="w-full rounded-md border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500"
						/>
					</div>
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-1.5" role="radiogroup" aria-label="Project color">
							{#each PROJECT_COLORS as color (color)}
								<button
									type="button"
									onclick={() => (newColor = color)}
									aria-label={`Select ${color} color`}
									aria-pressed={newColor === color}
									class={[
										'h-5 w-5 rounded-full transition-transform',
										PROJECT_COLOR_STYLES[color].dot,
										newColor === color
											? 'scale-110 ring-2 ring-slate-900 ring-offset-1'
											: 'opacity-75 hover:opacity-100'
									]}
								></button>
							{/each}
						</div>
						<button
							type="submit"
							disabled={creating || !newName.trim()}
							class="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
						>
							{creating ? 'Adding...' : 'Add'}
						</button>
					</div>
				</form>
			{/if}

			<ul class="space-y-1">
				{#each projects as project (project.id)}
					{@const count = taskCountsByProject[project.id] ?? 0}
					{@const isSelected = selectedProjectId === project.id}
					<li class="group relative flex items-center">
						<button
							type="button"
							onclick={() => onSelectProject(project.id)}
							class={[
								'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
								isSelected ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
							]}
						>
							<span class="flex min-w-0 items-center gap-2.5">
								<span
									class={[
										'h-2.5 w-2.5 shrink-0 rounded-full',
										PROJECT_COLOR_STYLES[project.color].dot
									]}
								></span>
								<span class="truncate">{project.name}</span>
							</span>
							<span
								class={[
									'ml-2 rounded-full px-2 py-0.5 text-xs font-semibold transition-opacity group-hover:opacity-0',
									isSelected ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'
								]}
							>
								{count}
							</span>
						</button>
						{#if projects.length > 1}
							<button
								type="button"
								onclick={() => void onDeleteProject(project.id)}
								title={`Delete ${project.name}`}
								aria-label={`Delete project ${project.name}`}
								class="absolute right-2 rounded p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 focus:opacity-100"
							>
								<svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
									<path
										fill-rule="evenodd"
										d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z"
										clip-rule="evenodd"
									/>
								</svg>
							</button>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	</nav>

	<div class="border-t border-slate-200 p-4">
		<div class="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/80">
			<div class="flex items-center justify-between text-xs font-semibold text-slate-700">
				<span>Completion</span>
				<span>{completionPercent}%</span>
			</div>
			<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
				<div
					class="h-full rounded-full bg-emerald-500 transition-all duration-300"
					style:width={`${completionPercent}%`}
				></div>
			</div>
			<p class="mt-2 text-xs text-slate-600">
				{completedCount} of {tasks.length} tasks done
			</p>
		</div>
	</div>
</aside>
