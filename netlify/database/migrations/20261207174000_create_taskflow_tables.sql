CREATE TABLE IF NOT EXISTS projects (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	color TEXT NOT NULL DEFAULT 'indigo' CHECK (
		color IN ('indigo', 'emerald', 'amber', 'rose', 'sky', 'violet')
	),
	description TEXT NOT NULL DEFAULT '',
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
	id TEXT PRIMARY KEY,
	title TEXT NOT NULL,
	description TEXT NOT NULL DEFAULT '',
	status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
	priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
	project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
	due_date TEXT,
	tags TEXT[] NOT NULL DEFAULT '{}',
	sort_order INTEGER NOT NULL DEFAULT 0,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks (project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status_order ON tasks (status, sort_order);

INSERT INTO projects (id, name, color, description)
VALUES
	('proj-launch', 'Product Launch', 'indigo', 'Go-to-market checklist and release coordination'),
	('proj-eng', 'Engineering', 'emerald', 'Core platform architecture, APIs, and reliability'),
	('proj-design', 'Design System', 'violet', 'Shared UI primitives, tokens, and accessibility')
ON CONFLICT (id) DO NOTHING;

INSERT INTO tasks (id, title, description, status, priority, project_id, due_date, tags, sort_order)
VALUES
	(
		'task-1',
		'Finalize onboarding flow copy',
		'Review welcome screens, empty states, and tooltip microcopy with marketing.',
		'todo',
		'high',
		'proj-launch',
		TO_CHAR(CURRENT_DATE + INTERVAL '2 days', 'YYYY-MM-DD'),
		ARRAY['copy', 'ux'],
		0
	),
	(
		'task-2',
		'Implement keyboard shortcuts for quick add',
		'Allow pressing N to open the new task modal and Escape to dismiss.',
		'in_progress',
		'medium',
		'proj-eng',
		TO_CHAR(CURRENT_DATE + INTERVAL '4 days', 'YYYY-MM-DD'),
		ARRAY['frontend', 'a11y'],
		0
	),
	(
		'task-3',
		'Audit color contrast on priority badges',
		'Ensure all priority and project pill combinations meet WCAG AA contrast.',
		'done',
		'low',
		'proj-design',
		TO_CHAR(CURRENT_DATE - INTERVAL '1 day', 'YYYY-MM-DD'),
		ARRAY['a11y', 'tokens'],
		0
	),
	(
		'task-4',
		'Set up automated backup for database',
		'Verify migrations and point-in-time recovery on Netlify Database.',
		'todo',
		'urgent',
		'proj-eng',
		TO_CHAR(CURRENT_DATE + INTERVAL '1 day', 'YYYY-MM-DD'),
		ARRAY['backend', 'reliability'],
		1
	),
	(
		'task-5',
		'Prepare launch changelog & demo video',
		'Record a 90-second walkthrough highlighting Kanban drag-and-drop and list view.',
		'in_progress',
		'high',
		'proj-launch',
		TO_CHAR(CURRENT_DATE + INTERVAL '3 days', 'YYYY-MM-DD'),
		ARRAY['marketing', 'demo'],
		1
	),
	(
		'task-6',
		'Document modal focus trap behavior',
		'Write guidelines for dialog focus management and ARIA attributes.',
		'done',
		'medium',
		'proj-design',
		TO_CHAR(CURRENT_DATE - INTERVAL '2 days', 'YYYY-MM-DD'),
		ARRAY['docs', 'a11y'],
		1
	)
ON CONFLICT (id) DO NOTHING;
