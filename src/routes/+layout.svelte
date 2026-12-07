<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>TaskFlow — Project & Task Management</title>
	<meta
		name="description"
		content="Organize projects, track task priorities, and manage workflows with TaskFlow's Kanban board and sortable list view."
	/>
	<meta name="theme-color" content="#4f46e5" />
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
