# Laravel Single-Backend Frontend Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Laravel the only backend for KaryaLab, with the React frontend authenticating through Sanctum and reading/writing every business action through Laravel domain endpoints, removing the Node `/api/state` prototype.

**Architecture:** Vite dev server proxies `/api` and `/sanctum` to Laravel. A small native `fetch` client (`src/lib/api.ts`) obtains the CSRF cookie, sends `X-XSRF-TOKEN`, and unwraps the `{ data, meta, message }` envelope. `KaryaLabContext` stops owning business state and becomes an API-backed adapter: session bootstrap (`/api/auth/user` → `/api/workspace`) fills the existing UI shapes through mappers, and every mutation calls a REST endpoint then refreshes. Laravel serves the built SPA from `backend/public` in production.

**Tech Stack:** Laravel 13 + Sanctum (session cookie), MySQL 8.4, React 19 + Vite 6 + TypeScript, native `fetch`, `node --test` for frontend unit tests, PHPUnit feature tests.

**Spec:** `docs/superpowers/specs/2026-12-14-laravel-single-backend-design.md`

## Global Constraints

- No new runtime dependencies in `package.json` or `backend/composer.json`.
- Keep existing visual design and component APIs; only the data source changes.
- `localStorage` may hold theme only (`karyalab_theme_v2`). No business data in browser storage.
- Backend envelope for domain endpoints is `{ data, meta?, message? }`; auth endpoints use `{ data: { user } }`.
- Auth mutations are same-origin with `credentials: 'include'` and `X-XSRF-TOKEN` header from the `XSRF-TOKEN` cookie.
- Guest requests must never crash: 401 on `/api/auth/user` and `/api/workspace` is an expected state.
- Public catalog only shows `Published` projects/needs; no private email or school reference code ever reaches the browser.
- Every task ends with a green check and a `git commit` + `git push origin main`.
- Commit messages use conventional prefixes (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).

## Review Focus

- Guest visits `/catalog`, `/needs`, `/partners`, `/matchmaker` and project detail: no request may throw, and no protected data may appear. (Task 3, Task 4)
- A stale or expired session (cookie present, server session gone) must degrade to guest, not to an error screen. (Task 3)
- Mutation failure with 422 must surface the server message in the UI instead of silently succeeding. (Task 6)
- A role without permission (e.g. unverified partner posting a need) must see the server's refusal, never an optimistic local success. (Task 7)
- `XSRF-TOKEN` missing on first unsafe request must trigger a cookie refetch and one retry, not a 419 shown to the user. (Task 2)

---

### Task 1: Fix public project detail authorization and normalize auth envelope

**Files:**
- Modify: `backend/app/Http/Controllers/Api/PublicCatalogController.php`
- Modify: `backend/app/Http/Controllers/Api/AuthController.php`
- Test: `backend/tests/Feature/PublicCatalogTest.php`
- Test: `backend/tests/Feature/AuthTest.php`

**Interfaces:**
- Produces: `GET /api/catalog/projects/{slug}` returns 200 for `Published` projects to guests, 404 otherwise.
- Produces: `POST /api/auth/login`, `GET /api/auth/user`, `POST /api/auth/register/student`, `POST /api/auth/register/partner` return `{ "data": { "user": {...} } }`.
- Produces: `POST /api/auth/logout` returns 204 with empty body.

- [ ] **Step 1: Write the failing tests**

```php
// backend/tests/Feature/PublicCatalogTest.php
public function test_guest_can_read_published_project_detail_by_slug(): void
{
    $project = $this->publishedProject($this->approvedStudent());

    $this->getJson("/api/catalog/projects/{$project->slug}")
        ->assertOk()
        ->assertJsonPath('data.id', $project->id)
        ->assertJsonMissingPath('data.privateEmail');
}

public function test_guest_cannot_read_unpublished_project_detail(): void
{
    $project = $this->publishedProject($this->approvedStudent(), [
        'status' => \App\Enums\ProjectStatus::Draft->value,
    ]);

    $this->getJson("/api/catalog/projects/{$project->slug}")->assertNotFound();
}
```

```php
// backend/tests/Feature/AuthTest.php — add
public function test_login_and_user_endpoints_use_data_envelope(): void
{
    $user = $this->admin();

    $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'KaryaLab#2026'])
        ->assertOk()
        ->assertJsonPath('data.user.id', $user->id)
        ->assertJsonPath('data.user.primary_role', 'admin');

    $this->getJson('/api/auth/user')
        ->assertOk()
        ->assertJsonPath('data.user.id', $user->id);
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd backend && php artisan test --filter='test_guest_can_read_published_project_detail_by_slug|test_login_and_user_endpoints_use_data_envelope'`
Expected: FAIL (404 for guest detail; `data.user` path missing).

- [ ] **Step 3: Fix detail authorization**

In `PublicCatalogController::project()`, replace the null-unsafe check:

```php
if (! Gate::allows('view', $project)) {
    return $this->error('Data tidak ditemukan.', 404);
}
```

Add `use Illuminate\Support\Facades\Gate;` to the imports.

- [ ] **Step 4: Normalize auth responses**

In `AuthController`, wrap each user payload:

```php
return response()->json(['data' => ['user' => new UserResource($user)]]);
```

Apply to `login`, `user`, `registerStudent`, and `registerPartner` (registration keeps its `201` status). Keep `logout` at `204` with no body.

- [ ] **Step 5: Run the full backend suite**

Run: `cd backend && php artisan test`
Expected: all green.

- [ ] **Step 6: Commit**

```bash
git add backend/app/Http/Controllers/Api/PublicCatalogController.php backend/app/Http/Controllers/Api/AuthController.php backend/tests
git commit -m "fix(api): allow guest project detail and normalize auth envelope"
git push origin main
```

---

### Task 2: API client with CSRF handling

**Files:**
- Create: `src/lib/api.ts`
- Create: `tests/api-client.test.ts`
- Modify: `package.json` (add `test:api` script)

**Interfaces:**
- Produces: `apiGet<T>(path: string, init?: RequestInit): Promise<T>`
- Produces: `apiSend<T>(method: 'POST'|'PUT'|'PATCH'|'DELETE', path: string, body?: unknown): Promise<T>`
- Produces: `class ApiError extends Error { status: number; errors: Record<string, string[]> }`
- Produces: `unwrap<T>(payload: unknown): T` — returns `payload.data` when present, otherwise the payload.
- Produces: `setCookieSource(fn: () => string)` — test seam for reading `document.cookie`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/api-client.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient } from '../src/lib/api.ts';

test('unsafe request fetches CSRF cookie then sends X-XSRF-TOKEN', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  let cookie = '';
  const fakeFetch = async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url === '/sanctum/csrf-cookie') {
      cookie = 'XSRF-TOKEN=abc123';
      return new Response(null, { status: 204 });
    }
    return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
  };

  const client = createApiClient({ fetchImpl: fakeFetch as typeof fetch, readCookie: () => cookie });
  const result = await client.send('POST', '/api/things', { a: 1 });

  assert.deepEqual(result, { ok: true });
  assert.equal(calls[0].url, '/sanctum/csrf-cookie');
  const headers = calls[1].init?.headers as Record<string, string>;
  assert.equal(headers['X-XSRF-TOKEN'], 'abc123');
  assert.equal(calls[1].init?.credentials, 'include');
});

test('401 on GET throws ApiError with status 401', async () => {
  const fakeFetch = async () =>
    new Response(JSON.stringify({ message: 'Tidak terautentikasi.' }), { status: 401 });
  const client = createApiClient({ fetchImpl: fakeFetch as typeof fetch, readCookie: () => '' });

  await assert.rejects(() => client.get('/api/auth/user'), (err: any) => err.status === 401);
});

test('422 exposes field errors from the envelope', async () => {
  const fakeFetch = async () =>
    new Response(JSON.stringify({ message: 'Data tidak valid.', errors: { title: ['Wajib diisi.'] } }), {
      status: 422,
    });
  const client = createApiClient({ fetchImpl: fakeFetch as typeof fetch, readCookie: () => '' });

  await assert.rejects(
    () => client.send('POST', '/api/projects', {}),
    (err: any) => err.status === 422 && err.errors.title[0] === 'Wajib diisi.'
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/api-client.test.ts`
Expected: FAIL — module `../src/lib/api.ts` not found.

- [ ] **Step 3: Implement `src/lib/api.ts`**

Exports `ApiError`, `createApiClient(options?)` returning `{ get, send }`, and a default `api` instance using `window.fetch` and `document.cookie`. Behaviour:
- `get(path)` sends `GET` with `credentials: 'include'` and `Accept: application/json`, then `unwrap`.
- `send(method, path, body)` first `GET /sanctum/csrf-cookie` when no `XSRF-TOKEN` cookie is readable, reads the cookie via `decodeURIComponent`, sets `X-XSRF-TOKEN` and `Content-Type: application/json`, then issues the request; on 419 it refetches the cookie once and retries.
- Non-2xx responses throw `ApiError` carrying `status`, server `message`, and `errors`.
- 204/empty body resolves `undefined`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/api-client.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Add the script and commit**

Add `"test:api": "node --test tests/api-client.test.ts"` to `package.json` scripts.

```bash
git add src/lib/api.ts tests/api-client.test.ts package.json
git commit -m "feat(web): add fetch client with Sanctum CSRF handling"
git push origin main
```

---

### Task 3: Vite proxy and session bootstrap

**Files:**
- Modify: `vite.config.ts`
- Create: `src/store/session.ts`
- Modify: `src/store/KaryaLabContext.tsx`

**Interfaces:**
- Consumes: `api.get`, `api.send`, `ApiError` from Task 2.
- Produces: `type SessionUser = { id: string; name: string; email: string; primaryRole: RoleKey; roles: string[]; permissions: string[] }`
- Produces: `loadSession(): Promise<SessionUser | null>` — returns `null` on 401.
- Produces: `login(email: string, password: string): Promise<SessionUser>`
- Produces: `logout(): Promise<void>`
- Produces: context fields `session: SessionUser | null`, `sessionLoading: boolean`, `signIn`, `signOut`.

- [ ] **Step 1: Configure the proxy**

In `vite.config.ts`, add:

```ts
server: {
  port: 5173,
  strictPort: false,
  proxy: {
    '/api': { target: 'http://localhost:8000', changeOrigin: false },
    '/sanctum': { target: 'http://localhost:8000', changeOrigin: false },
  },
},
```

- [ ] **Step 2: Implement `src/store/session.ts`**

`loadSession` calls `api.get('/api/auth/user')`, maps `data.user.primary_role` to `RoleKey` (values `student`, `partner`, `school_verifier`, `curator`, `admin`; anything else → `visitor`), and returns `null` when `ApiError.status === 401`. `login` calls `api.send('POST', '/api/auth/login', { email, password })` and maps the same way. `logout` calls `api.send('POST', '/api/auth/logout')`.

- [ ] **Step 3: Wire bootstrap into the provider**

In `KaryaLabContext.tsx`:
- Remove `loadInitialState`, `STORAGE_KEY`, the `/api/state` GET/PUT effects, `hydratedFromApiRef`, and `resetDemoData`'s localStorage writes.
- Add `session`, `sessionLoading` state and a mount effect calling `loadSession()`.
- Derive `role` from `session?.primaryRole ?? 'visitor'`; delete `setRoleState` and the simulated `setRole`. Keep `setRole` in the public type as a deprecated no-op only if a page still calls it — otherwise remove and fix call sites in this task.
- Initial `state` becomes `createInitialSeedState()` with all arrays emptied except `matchWeights` from `/api/matchmaker/config`.

- [ ] **Step 4: Verify guest and authenticated bootstrap**

Run: `npx tsc -b` → expect no type errors.
Run: `npm run dev` with Laravel running on `:8000`; open `http://localhost:5173` while logged out.
Expected: no console error, catalog page renders, Network shows `GET /api/auth/user` → 401 then `GET /api/catalog/projects` → 200.
Then log in via `POST /api/auth/login` (curl or a temporary button) and reload.
Expected: `GET /api/auth/user` → 200 with `data.user`.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts src/store/session.ts src/store/KaryaLabContext.tsx src/pages src/components
git commit -m "feat(web): proxy API to Laravel and bootstrap session state"
git push origin main
```

---

### Task 4: Public pages read Laravel catalog

**Files:**
- Create: `src/store/mappers.ts`
- Modify: `src/store/KaryaLabContext.tsx`
- Modify: `src/pages/CatalogPage.tsx`
- Modify: `src/pages/ProjectDetailPage.tsx`
- Modify: `src/pages/NeedsAndPartnersPage.tsx`
- Modify: `src/pages/MatchmakerPage.tsx`
- Create: `tests/mappers.test.ts`

**Interfaces:**
- Consumes: `api.get` from Task 2; `state.projects`, `state.partnerNeeds`, `state.partners` from Task 3.
- Produces: `mapProject(resource: ApiProject): Project`, `mapNeed(resource: ApiNeed): PartnerNeed`, `mapPartner(resource: ApiPartner): PartnerOrganization` — all IDs coerced with `String(...)`.
- Produces: `loadPublicData(): Promise<{ projects: Project[]; needs: PartnerNeed[]; partners: PartnerOrganization[] }>` fetching `/api/catalog/projects?perPage=100`, `/api/catalog/needs?perPage=100`, `/api/catalog/partners?perPage=100`.

- [ ] **Step 1: Write the failing mapper test**

```ts
// tests/mappers.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapProject, mapNeed } from '../src/store/mappers.ts';

test('mapProject coerces ids to strings and keeps readiness levels', () => {
  const mapped = mapProject({
    id: 7, slug: 's-7', title: 'T', tagline: 'G', categoryId: 'software',
    ownershipType: 'individual', ownerDisplayName: 'A', major: 'XI PPLG', year: 2027,
    tags: ['x'], technologies: ['React'], problemStatement: 'p', solutionSummary: 's',
    targetUsers: 'u', uniqueValue: 'v', documentationSummary: 'd', demoUrl: null,
    repositoryUrl: null, thirdPartyAssets: '', selfReadinessLevel: 3,
    verifiedReadinessLevel: null, status: 'Published', isDemoSample: false,
    publishedAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-02T00:00:00Z',
  } as any);
  assert.equal(mapped.id, '7');
  assert.equal(mapped.categoryId, 'software');
  assert.equal(mapped.verifiedReadinessLevel, null);
});

test('mapNeed coerces partner and category ids', () => {
  const mapped = mapNeed({ id: 3, partnerId: 2, title: 'N', categoryId: 'iot', priority: 'Tinggi',
    minReadinessLevel: 4, status: 'Published', requiredCapabilities: [], preferredTechnologies: [] } as any);
  assert.equal(mapped.id, '3');
  assert.equal(mapped.partnerId, '2');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/mappers.test.ts`
Expected: FAIL — `../src/store/mappers.ts` not found.

- [ ] **Step 3: Implement `src/store/mappers.ts`**

Each mapper reads the camelCase fields emitted by the Laravel resources (`ProjectResource`, `NeedResource`, `PartnerResource`) and fills the matching `src/domain/types.ts` shape, stringifying every id and defaulting nullable arrays to `[]`.

- [ ] **Step 4: Load public data in the provider**

In `KaryaLabContext.tsx`, on mount call `loadPublicData()` and `setState` with the mapped arrays; keep `matchWeights` from `/api/matchmaker/config`. Public page components keep their current props and read from `state` unchanged.

- [ ] **Step 5: Verify pages against Laravel**

Run: `npm run dev`, visit `/catalog`, open one project, visit `/needs`, `/partners`, `/matchmaker`.
Expected: cards render from Laravel seed data; the Network tab shows only `/api/catalog/*` calls; no private email or `REF-` string appears in any response body.

- [ ] **Step 6: Commit**

```bash
git add src/store/mappers.ts src/store/KaryaLabContext.tsx src/pages tests/mappers.test.ts
git commit -m "feat(web): load public catalog, needs, and partners from Laravel"
git push origin main
```

---

### Task 5: Authentication UI replaces role simulation

**Files:**
- Create: `src/pages/LoginPage.tsx`
- Modify: `src/pages/AboutAndRegisterPage.tsx`
- Modify: `src/components/Navbar.tsx`
- Modify: `src/App.tsx`
- Modify: `src/store/KaryaLabContext.tsx`

**Interfaces:**
- Consumes: `signIn`, `signOut`, `session` from Task 3.
- Produces: route `'login'` in `PageRoute`.
- Produces: `signIn(email: string, password: string): Promise<ActionFeedback>` — never throws; maps `ApiError` to a message.

- [ ] **Step 1: Add the login page**

`LoginPage.tsx` renders email/password fields, calls `signIn`, shows `ApiError.message` on failure, and navigates to `workspace` on success. Include the demo hint block with the seeded accounts (`admin@karyalab.test`, `verifier@karyalab.test`, `curator@karyalab.test`, `student@karyalab.test`, `partner@karyalab.test`, password `KaryaLab#2026`).

- [ ] **Step 2: Replace the role switcher**

In `Navbar.tsx`, replace the role `<select>` with: the signed-in name and role badge when `session` exists, plus a "Keluar" button calling `signOut`; a "Masuk" button navigating to `login` when it does not.

- [ ] **Step 3: Wire routes and workspace dispatch**

In `App.tsx`, add `case 'login': return <LoginPage />;` and dispatch the workspace by `session?.primaryRole`. When `session` is null on `workspace`, render `LoginPage`.

- [ ] **Step 4: Register flow uses Laravel**

In `AboutAndRegisterPage.tsx`, point `registerStudent` and `registerPartner` at `api.send('POST', '/api/auth/register/student' | '/api/auth/register/partner', ...)` and return the server message on 422.

- [ ] **Step 5: Verify**

Run: `npx tsc -b` → clean. Run `npm run dev`; log in as each of the five demo accounts and confirm the correct workspace renders and "Keluar" returns to guest.

- [ ] **Step 6: Commit**

```bash
git add src/pages/LoginPage.tsx src/pages/AboutAndRegisterPage.tsx src/components/Navbar.tsx src/App.tsx src/store/KaryaLabContext.tsx
git commit -m "feat(web): replace role simulation with Sanctum login and logout"
git push origin main
```

---

### Task 6: Workspace data from `/api/workspace` and student mutations

**Files:**
- Modify: `src/store/KaryaLabContext.tsx`
- Modify: `src/pages/workspaces/StudentWorkspace.tsx`
- Create: `src/store/actions/student.ts`
- Test: `tests/actions-student.test.ts`

**Interfaces:**
- Consumes: `api.send`, `ApiError` (Task 2); `session` (Task 3); `mapProject`, `mapNeed`, `mapPartner` (Task 4).
- Produces: `loadWorkspace(): Promise<KaryaLabState>` mapping every `/api/workspace` slice into the existing state shape.
- Produces: `src/store/actions/student.ts` with `updateStudentProfile(input)`, `createTeam(input)`, `respondInvitation(id, accept)`, `createProject(input)` — each returns `Promise<ActionFeedback>`.

- [ ] **Step 1: Write the failing action test**

```ts
// tests/actions-student.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStudentActions } from '../src/store/actions/student.ts';

test('createProject returns server validation message instead of throwing', async () => {
  const client = {
    send: async () => { const e: any = new Error('Data tidak valid.'); e.status = 422; e.errors = {}; throw e; },
  };
  const actions = createStudentActions(client as any);
  const result = await actions.createProject({ title: '' } as any);
  assert.equal(result.ok, false);
  assert.equal(result.message, 'Data tidak valid.');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/actions-student.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement workspace mapping and student actions**

`loadWorkspace` fetches `/api/workspace` and maps `students`, `partners`, `teams`, `teamInvitations`, `projects`, `partnerNeeds`, `collaborations`, `auditLogs`, `abuseReports`, `notifications`, `matchWeights`. Each student action posts to its route (`PUT /api/student/profile`, `POST /api/student/teams`, `POST /api/student/invitations/{id}/respond`, `POST /api/projects`) and returns `{ ok: true, message }` on success or the `ApiError` message on failure.

- [ ] **Step 4: Refresh after mutation**

In `KaryaLabContext.tsx`, after any successful action call `loadWorkspace()` and replace state. Remove the corresponding local mutation code paths (`createProject`, `createTeam`, `respondTeamInvitation`, `updateStudentPrivacy`).

- [ ] **Step 5: Verify**

Run: `node --test tests/actions-student.test.ts` → PASS.
Log in as `student@karyalab.test`; create a team and a draft project; confirm `projects` and `teams` rows in MySQL change and the UI reflects them after refresh.

- [ ] **Step 6: Commit**

```bash
git add src/store/actions/student.ts src/store/KaryaLabContext.tsx src/pages/workspaces tests/actions-student.test.ts
git commit -m "feat(web): back student workspace with Laravel workspace and project APIs"
git push origin main
```

---

### Task 7: Partner, collaboration, and consent mutations

**Files:**
- Create: `src/store/actions/partner.ts`
- Create: `src/store/actions/collaboration.ts`
- Modify: `src/store/KaryaLabContext.tsx`
- Modify: `src/pages/workspaces/PartnerWorkspace.tsx`
- Test: `tests/actions-collaboration.test.ts`

**Interfaces:**
- Consumes: `api.send`, `ApiError`; `loadWorkspace` (Task 6).
- Produces: `createNeed(input)`, `updateNeed(id, input)`, `deleteNeed(id)` in `actions/partner.ts`.
- Produces: `requestCollaboration(input)`, `respondCollaboration(id, decision, note)`, `grantConsent(input)`, `revokeConsent(collaborationId, consentId, reason)`, `updateProgress(id, status, note)` in `actions/collaboration.ts`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/actions-collaboration.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollaborationActions } from '../src/store/actions/collaboration.ts';

test('respondCollaboration surfaces 403 from server', async () => {
  const client = { send: async () => { const e: any = new Error('Akses ditolak untuk peran Anda.'); e.status = 403; throw e; } };
  const actions = createCollaborationActions(client as any);
  const result = await actions.respondCollaboration('1', 'Accepted', 'ok');
  assert.equal(result.ok, false);
  assert.equal(result.message, 'Akses ditolak untuk peran Anda.');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/actions-collaboration.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement partner and collaboration actions**

Map to `POST|PUT|DELETE /api/partner/needs`, `POST /api/collaborations`, `POST /api/collaborations/{id}/respond`, `POST /api/collaborations/{id}/consents`, `POST /api/collaborations/{id}/consents/{cid}/revoke`, `POST /api/collaborations/{id}/progress`. All return `ActionFeedback`.

- [ ] **Step 4: Wire the provider and refresh**

Replace `createPartnerNeed`, `createCollaborationRequest`, `respondCollaboration`, `grantCollaborationConsent`, `revokeCollaborationConsent`, `updateCollaborationProgress` in `KaryaLabContext.tsx` with the new actions plus `loadWorkspace()`.

- [ ] **Step 5: Verify the consent rule end to end**

Log in as `partner@karyalab.test` (verified org) and as `student@karyalab.test`. Accept a collaboration as the student, then confirm in MySQL that `collaboration_requests.status` is `Pending Consent` and no active consent row exists; grant consent, confirm status becomes `Authorized`; revoke, confirm `On Hold`. Also confirm an unverified partner receives 403 when posting a need.

- [ ] **Step 6: Commit**

```bash
git add src/store/actions/partner.ts src/store/actions/collaboration.ts src/store/KaryaLabContext.tsx src/pages/workspaces tests/actions-collaboration.test.ts
git commit -m "feat(web): back partner needs, collaboration, and consent with Laravel"
git push origin main
```

---

### Task 8: Verifier, curator, and admin mutations

**Files:**
- Create: `src/store/actions/governance.ts`
- Modify: `src/store/KaryaLabContext.tsx`
- Modify: `src/pages/workspaces/VerifierAndCuratorWorkspace.tsx`
- Modify: `src/pages/workspaces/AdminWorkspace.tsx`
- Test: `tests/actions-governance.test.ts`

**Interfaces:**
- Consumes: `api.send`, `ApiError`; `loadWorkspace` (Task 6).
- Produces: `decideStudent(profileId, decision, reason)`, `reviewReadiness(projectId, decision, verifiedLevel, feedback)`, `finalApproveStudent(profileId, decision, reason)`, `verifyPartner(orgId, decision, reason)`, `moderateProject(projectId, decision, reason)`, `moderateNeed(needId, decision, reason)`, `updateMatchWeights(weights)`, `resolveAbuseReport(id, note)` in `actions/governance.ts`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/actions-governance.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGovernanceActions } from '../src/store/actions/governance.ts';

test('moderateProject returns ok with server message on success', async () => {
  const client = { send: async () => ({ status: 'Published' }) };
  const actions = createGovernanceActions(client as any);
  const result = await actions.moderateProject('1', 'Published', 'Sesuai pedoman.');
  assert.equal(result.ok, true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/actions-governance.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement governance actions**

Map to `POST /api/verifier/students/{id}/decision`, `POST /api/curator/projects/{id}/review`, `POST /api/admin/students/{id}/final-approval`, `POST /api/admin/partners/{id}/verify`, `POST /api/admin/projects/{id}/moderate`, `POST /api/admin/needs/{id}/moderate`, `PUT /api/admin/matchmaker-config`, `POST /api/admin/abuse-reports/{id}/review`.

- [ ] **Step 4: Replace local governance logic**

In `KaryaLabContext.tsx`, replace `reviewStudentBySchool`, `reviewProjectReadiness`, `adminFinalReviewStudent`, `adminReviewPartner`, `adminModerateProject`, `adminModerateNeed`, `updateMatchWeights`, `resolveAbuseReport` with the new actions plus `loadWorkspace()`.

- [ ] **Step 5: Verify each role**

Log in as `verifier@karyalab.test`, `curator@karyalab.test`, `admin@karyalab.test`; perform one decision per workspace and confirm the MySQL row and the `audit_logs` row change, and that the catalog reflects an admin publish decision.

- [ ] **Step 6: Commit**

```bash
git add src/store/actions/governance.ts src/store/KaryaLabContext.tsx src/pages/workspaces tests/actions-governance.test.ts
git commit -m "feat(web): back verifier, curator, and admin actions with Laravel"
git push origin main
```

---

### Task 9: Notifications, abuse reports, and removal of legacy state server

**Files:**
- Create: `src/store/actions/notifications.ts`
- Modify: `src/store/KaryaLabContext.tsx`
- Modify: `src/components/ReportModal.tsx`
- Modify: `src/App.tsx`
- Delete: `server.mjs`
- Delete: `tests/security.test.mjs`
- Modify: `package.json`
- Modify: `railway.json`
- Modify: `README.md`

**Interfaces:**
- Consumes: `api.send`, `api.get`.
- Produces: `markAllRead()`, `markRead(id)`, `submitAbuseReport(input)` in `actions/notifications.ts`.

- [ ] **Step 1: Implement notification and report actions**

`markAllRead` → `POST /api/notifications/read-all`; `markRead` → `POST /api/notifications/{id}/read`; `submitAbuseReport` → `POST /api/abuse-reports`. Wire `ReportModal.tsx` and `markNotificationsRead` to them, then refresh.

- [ ] **Step 2: Remove the reset-demo control**

In `App.tsx`, delete the "Reset Data Demo" button and the `resetDemoData` usage; keep the footer copy.

- [ ] **Step 3: Delete the legacy server and its test**

```bash
git rm server.mjs tests/security.test.mjs
```

Remove `mysql2` from `package.json` dependencies and the `start` script; delete `tests/domain.test.ts` only if it imports removed seed fixtures — otherwise keep it, since `src/domain/*` remains pure logic used by the UI.

- [ ] **Step 4: Point production at Laravel**

In `railway.json`, set `"buildCommand": "npm run build && cd backend && composer install --no-dev --optimize-autoloader && php artisan migrate --force"` and `"startCommand": "cd backend && php artisan serve --host=0.0.0.0 --port=$PORT"`, with `"healthcheckPath": "/up"`. Update `vite.config.ts` `build.outDir` to `'backend/public/app'` and `base: '/app/'` **only if** the README documents Laravel serving `public/app`; otherwise leave the build in `dist/` and document that the SPA is served separately. Pick the `dist/` option unless a Laravel static route for `public/app` is added in this task; state the choice in the README.

- [ ] **Step 5: Update the README**

Replace the `server.mjs` runtime section with: prerequisites (PHP 8.3+, Composer, Node 20+), `composer install`, `php artisan migrate --seed`, `php artisan serve`, `npm run dev`, the demo accounts, and the note that Laravel is the only backend.

- [ ] **Step 6: Full verification**

Run: `cd backend && php artisan test` → green.
Run: `node --test tests/` → green.
Run: `npm run build` → succeeds.
Run: `grep -rn "api/state" src server.mjs 2>/dev/null` → no matches.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: remove Node state server, wire notifications, document Laravel-only runtime"
git push origin main
```

---

### Task 10: Documentation and milestone log

**Files:**
- Modify: `.KaryaLab-Planning/IMPLEMENTATION-LOG.md`
- Modify: `README.md`

- [ ] **Step 1: Record the milestone**

Append a "Milestone 5 — Integrasi Frontend ke Laravel" section: the chosen approach, what was removed (`/api/state`, `server.mjs`, business localStorage, role simulation), the new client and mappers, the verification performed per task, and the commit SHAs.

- [ ] **Step 2: Final full check**

Run: `cd backend && php artisan test` and `node --test tests/` and `npm run build`; all green.

- [ ] **Step 3: Commit**

```bash
git add .KaryaLab-Planning/IMPLEMENTATION-LOG.md README.md
git commit -m "docs: record Milestone 5 frontend-backend integration"
git push origin main
```
