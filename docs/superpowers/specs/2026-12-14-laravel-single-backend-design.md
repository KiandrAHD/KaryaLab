# Laravel Single-Backend Frontend Integration

## Intent

Replace prototype state storage with Laravel domain API. Users sign in through Sanctum session. Server controls identity, role, authorization, validation, persistence, audit, consent, and privacy. React becomes UI only.

## Goals

- Laravel owns all business data and mutation.
- React uses `/sanctum/csrf-cookie` plus Laravel `/api/*` endpoints.
- Current public catalog, needs, partners, project detail, matchmaker, and authenticated workspaces read server data.
- Current forms call matching REST mutations and refresh only server state.
- Real authenticated user controls workspace role. No role-switch simulation.
- Remove browser business state and legacy Node state API.

## Non-goals

- New product functionality.
- Real-time updates, offline mode, mobile app.
- Reworking visual design.

## Constraints

- Keep existing React, Vite, Laravel, Sanctum dependencies. Add none.
- Preserve public privacy filtering in Laravel resources.
- Keep theme preference in localStorage; it is UI preference, not business data.
- Main branch commits after each major verified change, per user instruction.

## Approaches

1. **Laravel backend sole authority — selected.** Vite proxies browser requests to Laravel in development. Browser gets Sanctum CSRF cookie, then domain endpoints. React maps API resources into existing display types while mutations call REST endpoints. Remove `server.mjs`, `mysql2`, `/api/state`, and business-state localStorage.
2. **Dual demo/backend modes — rejected.** Two authority paths would drift and weaken testing.
3. **Public pages first — rejected.** Leaves workspace mutations and identity simulated, so integration remains incomplete.

## Design

### HTTP client

Create small native `fetch` client. It sends `Accept: application/json`, same-origin credentials, retrieves CSRF cookie before first unsafe request, unwraps Laravel `{ data, meta, message }`, and returns API errors as typed messages. Vite development proxy forwards `/api`, `/sanctum`, and `/login` cookie paths to Laravel.

### Session and data bootstrap

At app load, fetch `/api/auth/user`. If authenticated, fetch `/api/workspace`. If guest, load public catalog endpoint data only. The authenticated user resource maps its server role to workspace view. Session changes refresh bootstrap data. No client-selected role or active demo identity remains.

### State boundary

Keep existing context as UI adapter during migration, populated exclusively from API resources. Replace local mutation logic one action at a time with API calls and post-success workspace refresh. Delete fixture-only persistence, state hydration, `/api/state` reads/writes, and reset-demo UI. Keep loading/error state local to UI.

### Page order

1. API client, Vite proxy, session bootstrap, public catalog hydration.
2. Public pages: catalog, project detail, needs, partners, matchmaker.
3. Auth login/register/logout and nav/session UI.
4. Student and partner workspace reads/mutations.
5. Verifier, curator, admin, collaboration, consent, notification, abuse-report actions.
6. Delete legacy Node state server and dependencies; document Laravel launch.

### Validation

- TypeScript build.
- Existing domain/security tests updated to no longer expect client-owned business state.
- Laravel feature suite remains green.
- Browser smoke test: guest catalog, login, workspace, one authorized mutation, logout; inspect Laravel request lenses and browser events if site linked.

## Deliberate calls

- Keep legacy UI shapes temporarily through explicit mapper functions. Reduces visual churn while API migration completes.
- Migrate endpoint-by-endpoint, not one giant rewrite. Each commit remains runnable and reversible.
- Do not add a client data library. Native `fetch` plus context suits current application size.
