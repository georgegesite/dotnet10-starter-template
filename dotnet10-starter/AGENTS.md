# Repository Guidelines

## Project Structure

This repository is a .NET 10 and React/Vite starter. `dotnet10-starter.Server/` contains the ASP.NET Core API, startup configuration, controllers, settings, and launch profiles. `dotnet10-starter.client/` contains the React app (`src/`), static public files (`public/`), Vite/ESLint configuration, and npm metadata. The root `dotnet10-starter.slnx` builds both projects. There are currently no test projects or test directories.

## Build, Test, and Development

- `dotnet build dotnet10-starter.slnx` restores and builds the server and client projects.
- `dotnet run --project dotnet10-starter.Server` runs the ASP.NET Core host; its SPA proxy starts the Vite development server.
- `cd dotnet10-starter.client; npm ci` installs the locked client dependencies.
- `npm run dev` starts Vite independently; `npm run build` creates the production client bundle and `npm run preview` serves that bundle locally.
- `npm run lint` runs ESLint on the client.

No automated test suite is configured yet. If adding tests, place them in a clearly named test project or client test directory and document the command here.

## Coding Style & Naming

Follow the existing framework conventions: C# uses four-space indentation, PascalCase for types and public members, and nullable reference types; React files use `.jsx`, component names use PascalCase, and JavaScript uses two-space indentation with semicolons omitted. Keep related API code under `Controllers/` and UI code under `src/`. Run `npm run lint` after client changes. Do not edit generated output such as `bin/`, `obj/`, or `dist/`.

## Testing Guidelines

There is no current test framework or coverage requirement. For changes, run `dotnet build dotnet10-starter.slnx` and, when changing client code, `npm run lint` and `npm run build`. Add focused automated tests alongside any new test infrastructure.

## Commits & Pull Requests

The repository has no commit history yet, so no established commit convention can be inferred. Use short, imperative commit subjects (for example, `Add health endpoint`). Pull requests should explain the user-visible change, summarize implementation choices, list validation commands and results, and include screenshots for UI changes. Link related issues when available.

## Configuration & Security

Keep machine-specific values and secrets out of committed settings files. Use ASP.NET Core user secrets or environment variables for local credentials, and avoid committing generated files or local IDE state.
