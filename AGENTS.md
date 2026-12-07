# AGENTS.md

## Project Overview

TaskFlow is a collaborative task tracking application designed
to help users organise tasks, monitor progress, and collaborate
efficiently.

The application will support task creation, task assignment,
status tracking, filtering, and collaboration through a
responsive user interface.

### Core Objectives

- Build a responsive and intuitive task management interface.
- Support dynamic task status tracking.
- Enable collaboration between users.
- Persist task data through REST APIs.
- Maintain a modular and maintainable codebase.
- Provide a consistent experience across desktop, tablet,
  and mobile devices.
- Optimize build for fast loading, bundle size and SEO optimization.

## Technology Stack

### Frontend

- SvelteKit
- Svelte 5
- TypeScript
- Tailwind CSS
- REST APIs

### Development Tools

- Git
- npm
- Vitest
- Playwright

Use the existing project configuration where available.
Do not introduce alternative frameworks without approval.

## General Instructions

Before implementing a feature:

1. Understand the requirements.
2. Inspect the relevant files.
3. Identify existing components and utilities.
4. Check whether the functionality already exists.
5. Plan the smallest maintainable implementation.

Do not rewrite unrelated code.

Do not introduce unnecessary dependencies.

## Application Architecture

Use SvelteKit's file-based routing and organise the
application around features.

Suggested structure:

```text
taskflow/
├── AGENTS.md
├── package.json
├── svelte.config.js
├── vite.config.ts
├── src/
│   ├── app.html
│   ├── lib/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── tasks/
│   │   ├── features/
│   │   │   └── tasks/
│   │   │       ├── components/
│   │   │       ├── services/
│   │   │       ├── types.ts
│   │   │       └── utils.ts
│   │   ├── stores/
│   │   ├── services/
│   │   └── utils/
│   └── routes/
│       ├── +layout.svelte
│       ├── +page.svelte
│       ├── tasks/
│       │   └── +page.svelte
│       └── settings/
│           └── +page.svelte
├── static/
└── tests/
```

This structure is a starting point. Keep the architecture
simple and expand it only when the application requires it.

## Svelte Development

Use Svelte 5 syntax and runes.

- Use `$state` for reactive state.
- Use `$derived` for computed values.
- Use `$effect` only for side effects.
- Use `$props` for component properties.
- Use `$bindable` only when two-way binding is necessary.

Prefer declarative reactivity over manual DOM manipulation.

Do not use legacy Svelte syntax when an equivalent
Svelte 5 approach is appropriate.

Avoid using `$effect` to calculate values that can
be expressed with `$derived`.

## Component Development

Build reusable components when they improve consistency
and maintainability.

Keep components focused on a single responsibility.

Potential components include:

- TaskCard
- TaskList
- TaskForm
- TaskStatusBadge
- TaskFilter
- SearchInput
- Modal
- Button
- LoadingIndicator
- EmptyState

Use component props to configure reusable components.

Avoid unnecessarily large components and duplicated
markup.

Do not create abstractions prematurely.

## State Management

Use Svelte 5 runes for reactive state.

Keep state as close as possible to the components
that use it.

Use shared state only when multiple components
need access to the same data.

Separate:

- Server data
- Temporary UI state
- Form state
- Derived values

Avoid storing redundant state.

Use SvelteKit load functions for data that belongs
to a route.

Use shared reactive state for client-side data that
must remain accessible across components.

## Task Management

Task status should be represented using a consistent
set of values.

Suggested statuses:

- Todo
- In Progress
- Completed

Suggested priorities:

- Low
- Medium
- High

Use TypeScript types or unions to prevent invalid
status and priority values.

A task may contain:

- id
- title
- description
- status
- priority
- assignee
- createdAt
- updatedAt

These fields are a proposed starting point.
Keep the frontend data model consistent with
the backend API contract.

## API Integration

Use REST APIs for persistent data storage.

Centralise API communication in service modules.

Example responsibilities:

- Fetch tasks
- Create tasks
- Update tasks
- Change task status
- Delete tasks
- Assign tasks

Use SvelteKit's server-side capabilities when
handling credentials or private API communication.

Do not expose private API keys in browser code.

Use environment variables for configuration.

Do not invent API endpoints or response formats.
Define the API contract before implementing
backend-dependent functionality.

Handle:

- Loading states
- Empty states
- Error states
- Successful responses
- Failed mutations

Do not assume that a request succeeded without
checking the response.

## Styling

Use Tailwind CSS for styling.

Follow mobile-first responsive design principles.

- Use consistent spacing and typography.
- Avoid unnecessary custom CSS.
- Prevent horizontal overflow.
- Ensure forms and task cards work on small screens.
- Use responsive grid and flex layouts.
- Maintain visual consistency across components.

Prefer reusable design tokens and utility patterns
over arbitrary values.

## Accessibility

- Use semantic HTML.
- Ensure keyboard accessibility.
- Provide labels for form controls.
- Maintain visible focus states.
- Use sufficient colour contrast.
- Do not rely on colour alone to indicate status.
- Use buttons for actions and links for navigation.
- Ensure dialogs support appropriate keyboard behaviour.

## TypeScript

Use TypeScript for application logic and data models.

- Define explicit types for task data.
- Avoid `any` unless there is a justified reason.
- Use type-safe API responses.
- Keep shared types in appropriate feature modules.
- Validate external data at runtime when necessary.

## Error Handling

Provide clear feedback when:

- Tasks cannot be loaded.
- Task creation fails.
- Task updates fail.
- Task deletion fails.
- The backend is unavailable.

Do not expose raw stack traces or sensitive
backend information to users.

## Testing

Use Vitest for unit and component tests.

Use Playwright for end-to-end testing.

Test important workflows:

- Creating a task
- Editing a task
- Changing task status
- Filtering tasks
- Deleting a task
- Handling API failures

Run relevant checks before completing a task.

Do not claim tests passed unless they were
actually executed.

## Git Workflow

- Keep changes focused.
- Use descriptive commit messages.
- Do not overwrite unrelated changes.
- Do not modify Git history without approval.
- Never commit credentials or secrets.
- Keep generated files out of version control
  unless required by the project.

## Environment Variables

Use environment variables for configuration.

Document required variables in `.env.example`.

Never commit real credentials.

Remember that public frontend environment variables
are exposed to the browser.

Use private server-side environment variables
for sensitive configuration.

## Documentation

Update documentation when introducing:

- New features
- New API endpoints
- New environment variables
- Significant architectural changes
- New development commands

## Completion Criteria

A task is complete when:

1. The requested functionality is implemented.
2. The code follows Svelte 5 conventions.
3. TypeScript checks pass.
4. Relevant tests pass.
5. API errors are handled appropriately.
6. The interface is responsive and accessible.
7. No unrelated functionality is broken.
8. Changes are summarised clearly.
