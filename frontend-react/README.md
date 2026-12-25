# Doccano Frontend

The React frontend for doccano. It uses the Django backend for APIs, authentication, and media storage.

## Tech Stack

- React and TypeScript
- Vite for development and builds
- TanStack Query for server state
- shadcn/ui and Tailwind CSS for UI components and styling
- react-i18next for internationalization
- Biome for linting and formatting

## Getting Started

Use Node.js 24 (see [`.nvmrc`](../.nvmrc)) and the pnpm version specified in [`package.json`](package.json).

Set up and start Django on port 8000 by following the [backend setup guide](../docs/install_and_upgrade_doccano.md#backend). Start Celery if you need to import or export datasets.

From the repository root, run the following commands in a separate terminal.

```bash
cd frontend-react
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://localhost:5173/>.

Vite proxies `/v1/`, `/social/`, and `/media/` to Django so that API requests, authentication, and media access use the same browser origin and Django session cookies. The default backend URL is `http://127.0.0.1:8000`.

To use a different backend URL, set `API_URL` when starting Vite.

```bash
API_URL=http://127.0.0.1:8001 pnpm dev
```

## Development Commands

Run these commands from `frontend-react/`.

| Command             | Description                          |
| ------------------- | ------------------------------------ |
| `pnpm dev`          | Start the development server         |
| `pnpm lint`         | Check code with Biome                |
| `pnpm format`       | Format source files with Biome       |
| `pnpm format:check` | Check formatting                     |
| `pnpm build`        | Type-check and build the application |

CI runs lint, the formatting check, and the build.

## Build

Vite writes the built application to `backend/client/react/dist/`. Django serves the HTML and exposes the static assets under `/static/react/assets/`.

To build and serve the application locally through Django, run the following commands from the repository root after completing the backend setup.

```bash
(cd frontend-react && pnpm build)
cd backend
DEBUG=True uv run --locked python manage.py collectstatic --noinput
DEBUG=True uv run --locked python manage.py runserver
```

Open <http://127.0.0.1:8000/>. Repeat the build and `collectstatic` after changing the frontend.

See the [installation guide](../docs/install_and_upgrade_doccano.md) for Docker and Python package builds.

## Project Structure

| Directory                              | Responsibility                                      |
| -------------------------------------- | --------------------------------------------------- |
| `src/app/`                             | Routing and application-level providers             |
| `src/pages/`                           | Page layouts and feature composition                |
| `src/features/`                        | Feature-specific components, APIs, hooks, and types |
| `src/components/`                      | Shared UI components and layouts                    |
| `src/lib/`, `src/hooks/`, `src/utils/` | Shared infrastructure, hooks, and utilities         |
| `src/locales/`                         | Translation resources                               |
| `src/styles/`, `src/assets/`           | Global styles and static assets                     |

## Development Guidelines

- Organize feature-specific code under `src/features/<feature-name>/`, with `api/`, `components/`, `hooks/`, `types.ts`, and `utils.ts` as needed. Keep feature-specific CSS alongside its components and TanStack Query keys near the corresponding API.
- Keep dependencies flowing from `app` to `pages` to `features` to shared modules. Use kebab-case for file and directory names, relative imports within a feature, and `@/` imports across features and shared modules.
- Reuse shadcn/ui components from `src/components/ui/`. Manage the Tailwind CSS theme in `src/styles/globals.css`.
- Use react-i18next for UI strings and update the relevant files under `src/locales/`. See the [internationalization guide](../docs/advanced/internationalization.md).
