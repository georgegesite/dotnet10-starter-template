# .NET 10 and React starter

The starter uses ASP.NET Core Identity and SQLite for local accounts. Create an account, sign in, and open the protected five-day forecast.

## Local setup

From the directory containing `dotnet10-starter.slnx`, run these commands with the .NET 10 SDK and a Node.js version compatible with Vite.

```powershell
dotnet dev-certs https --trust
dotnet tool restore
dotnet ef database update --project dotnet10-starter.Server
dotnet run --project dotnet10-starter.Server
```

Open `https://localhost:7059`. The development host starts Vite and directs the browser to `https://localhost:61107`, where Vite proxies account and forecast requests to ASP.NET Core over HTTPS.

The migration creates the local `dotnet10-starter.Server/accounts.db` database. Accounts persist across server restarts. Set `ConnectionStrings__Accounts` to override the connection string. Use an absolute SQLite path when running the CLI and server from different directories. Apply migrations to that database before starting the app.

## Account API

The app shell and `GET /api/auth/token`, `POST /api/auth/register`, and `POST /api/auth/sign-in` are public. `GET /api/auth/me`, `POST /api/auth/sign-out`, and `GET /weatherforecast` require the Identity session cookie.

For each state-changing request, fetch `GET /api/auth/token` and send the returned `requestToken` in the `X-CSRF-TOKEN` header with the browser’s cookies. Get a fresh request token after signing in or out because it is tied to the current identity. MVC applies this validation by default to state-changing controller actions. Registration creates the account and leaves sign-in to the user.

Add `[Authorize]` to protect a controller or an action and `[AllowAnonymous]` to make selected actions public. API requests without a valid session get HTTP 401. Authenticated requests that fail an authorization policy get HTTP 403.

## Tests

```powershell
dotnet test dotnet10-starter.IntegrationTests
```

The integration suite applies the checked-in migration to isolated SQLite databases and uses cookie-retaining HTTP clients.
