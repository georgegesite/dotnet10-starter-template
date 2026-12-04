# Repository Guidelines

## Project Structure

This repository is a .NET 10 and React/Vite starter. `dotnet10-starter.Server/` contains the ASP.NET Core API, startup configuration, controllers, settings, and launch profiles. `dotnet10-starter.client/` contains the React app (`src/`), static public files (`public/`), Vite/ESLint configuration, and npm metadata. `dotnet10-starter.IntegrationTests/` exercises the public HTTP API with isolated SQLite databases. The root `dotnet10-starter.slnx` builds these projects.

## Build, Test, and Development

- `dotnet build dotnet10-starter.slnx` restores and builds the server and client projects.
- Follow [Local setup](README.md#local-setup) before running `dotnet run --project dotnet10-starter.Server`. The HTTPS launch profile starts the Vite development server through the SPA proxy.
- `dotnet test dotnet10-starter.IntegrationTests` runs the API integration suite.
- `cd dotnet10-starter.client; npm ci` installs the locked client dependencies.
- `npm run dev` starts Vite independently; `npm run build` creates the production client bundle and `npm run preview` serves that bundle locally.
- `npm run lint` runs ESLint on the client.

## Coding Style & Naming

Follow the existing framework conventions: C# uses four-space indentation, PascalCase for types and public members, and nullable reference types; React files use `.jsx`, component names use PascalCase, and JavaScript uses two-space indentation with semicolons omitted. Keep related API code under `Controllers/` and UI code under `src/`. Run `npm run lint` after client changes. Do not edit generated output such as `bin/`, `obj/`, or `dist/`.

## Testing Guidelines

For changes, run `dotnet build dotnet10-starter.slnx`. For API changes, run the integration suite. For client changes, run `npm run lint` and `npm run build`.

## Commits & Pull Requests

The repository has no commit history yet, so no established commit convention can be inferred. Use short, imperative commit subjects (for example, `Add health endpoint`). Pull requests should explain the user-visible change, summarize implementation choices, list validation commands and results, and include screenshots for UI changes. Link related issues when available.

## Configuration & Security

Keep machine-specific values and secrets out of committed settings files. Use ASP.NET Core user secrets or environment variables for local credentials, and avoid committing generated files or local IDE state.
