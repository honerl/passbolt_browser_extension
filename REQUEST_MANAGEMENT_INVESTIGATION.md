# Request Management Domain - Implementation Investigation

## Table of Contents

- [1. UI Ownership](#1-ui-ownership)
- [2. Existing Feature Reference](#2-existing-feature-reference)
- [3. Navigation Integration](#3-navigation-integration)
- [4. Port Events](#4-port-events)
- [5. API Contract](#5-api-contract)
- [6. Required New Files](#6-required-new-files)
- [7. Required Modified Files](#7-required-modified-files)
- [8. Test Plan](#8-test-plan)
- [9. Risks and Unresolved Questions](#9-risks-and-unresolved-questions)
- [10. Recommended Implementation Sequence](#10-recommended-implementation-sequence)

---

## 1. UI Ownership

**Verdict: UI lives in `passbolt-styleguide` repository, NOT in this browser extension repo.**

| Component Type | Repository |
|----------------|-----------|
| React components (views, pages, forms, dialogs) | `passbolt-styleguide` |
| Shared entities, models, API services | `passbolt-styleguide` (under `src/shared/`) |
| CSS themes, fonts, images | `passbolt-styleguide` |
| Background page logic (controllers, services, crypto) | `passbolt_browser_extension` |
| Content script bootstrap / entry points | `passbolt_browser_extension` |
| Extension wiring (ports, pagemods, manifests) | `passbolt_browser_extension` |

### Styleguide Integration

The `passbolt-styleguide` is a production dependency (`^5.13.1`). All React components import from paths like:

```
passbolt-styleguide/src/react-extension/ExtApp
passbolt-styleguide/src/react-extension/ExtBootstrapApp
passbolt-styleguide/src/shared/models/entity/...
```

### Where Components Render

| Entry Point | Imports From |
|-------------|--------------|
| `src/all/contentScripts/js/app/App.js` | `passbolt-styleguide/src/react-extension/ExtBootstrapApp` |
| `src/all/webAccessibleResources/js/app/App.js` | `passbolt-styleguide/src/react-extension/ExtApp` |
| `src/all/webAccessibleResources/js/app/QuickAccess.js` | `passbolt-styleguide/src/react-quickaccess/ExtQuickAccess` |

### Build Integration

- Babel transpilation includes `node_modules/passbolt-styleguide` explicitly
- Code splitting vendors all `node_modules` except `passbolt-styleguide` into `vendors.js`
- `CopyWebpackPlugin` copies styleguide's static assets (CSS, images, fonts, locales)

### Summary for Request Management

| What You're Building | Where It Goes |
|---------------------|---------------|
| React components (views, pages, forms, dialogs) | `passbolt-styleguide` repo |
| Background page logic (controllers, services, API) | `passbolt_browser_extension` repo |
| Content script bootstrap / entry points | `passbolt_browser_extension` repo |
| Shared entities, models | `passbolt-styleguide` repo |

---

## 2. Existing Feature Reference

**Recommended template: Groups** (cleanest CRUD pattern with all 4 operations)

### Why Groups?

| Feature | CRUD Completeness | Complexity | Reference Quality |
|---------|-------------------|------------|-------------------|
| **Groups** | CREATE, FIND, UPDATE, DELETE | Clean, well-separated | **Best template** |
| Resources | CREATE, FIND, UPDATE, DELETE + move, share, import/export | High (encryption, secrets, metadata) | Most complete but complex |
| Folders | CREATE, FIND, UPDATE, DELETE + move, share | Medium | Good reference |
| Comments | CREATE, FIND, DELETE (no update) | Low | Incomplete CRUD |
| Tags | FIND, UPDATE, DELETE (no create) | Low | Incomplete CRUD |

### Groups Feature - Complete File Inventory

#### Layer: API Service (Low-level HTTP client)

```
src/all/background_page/service/api/group/groupApiService.js
```

- Operations: `get()`, `findAll()`, `create()`, `update()`, `updateDryRun()`, `delete()`
- Extends `AbstractService` from styleguide

#### Layer: Domain Services (Business logic / orchestration)

```
src/all/background_page/service/group/createGroupService.js
src/all/background_page/service/group/findGroupsService.js
src/all/background_page/service/group/getOrFindGroupsService.js
src/all/background_page/service/group/findAndUpdateGroupsLocalStorageService.js
src/all/background_page/service/group/groupUpdateService.js
src/all/background_page/service/group/groupUpdateSecretsCryptoService.js
src/all/background_page/service/group/getOrFindGroupsUsersService.js
```

#### Layer: Local Storage Service

```
src/all/background_page/service/local_storage/groupLocalStorage.js
```

#### Layer: Model

```
src/all/background_page/model/group/groupModel.js
```

- Provides: `getById()`, `updateDryRun()`, `deleteDryRun()`, `delete()`

#### Layer: Entity / Collection

```
src/all/background_page/model/entity/group/update/groupUpdateEntity.js
src/all/background_page/model/entity/group/update/groupUpdatesCollection.js
src/all/background_page/model/entity/group/update/groupUpdateDryRunResultEntity.js
src/all/background_page/model/entity/group/transfer/groupDeleteTransferEntity.js
src/all/background_page/model/entity/groupUser/change/groupUserChangeEntity.js
src/all/background_page/model/entity/groupUser/change/groupUserChangesCollection.js
src/all/background_page/model/entity/groupUser/transfer/groupUserTransferEntity.js
src/all/background_page/model/entity/groupUser/transfer/groupUserTransfersCollection.js
src/all/background_page/model/entity/secret/groupUpdate/groupUpdateSecretsCollection.js
```

Note: `GroupEntity` itself is imported from `passbolt-styleguide`

#### Layer: Controllers

```
src/all/background_page/controller/group/groupCreateController.js
src/all/background_page/controller/group/groupUpdateController.js
src/all/background_page/controller/group/findMyGroupsController.js
src/all/background_page/controller/group/getOrFindGroupsController.js
src/all/background_page/controller/group/getOrFindGroupsUsersController.js
src/all/background_page/controller/group/updateAllGroupsLocalStorageController.js
```

#### Layer: Events (Port message router)

```
src/all/background_page/event/groupEvents.js
```

Listens to:
- `passbolt.groups.create`
- `passbolt.groups.update`
- `passbolt.groups.delete`
- `passbolt.groups.delete-dry-run`
- `passbolt.groups.find-my-groups`
- `passbolt.groups.get-by-ids`
- `passbolt.groups_users.get-by-group-id`
- `passbolt.groups.update-local-storage`

#### Layer: Pagemod Registration

```
src/all/background_page/pagemod/appPagemod.js         (line 73: GroupEvents in events array)
src/all/background_page/pagemod/quickAccessPagemod.js (line 50: GroupEvents in events array)
```

#### Layer: Tests (19 files)

```
service/api/group/groupApiService.test.js
service/group/createGroupService.test.js
service/group/findGroupsService.test.js
service/group/getOrFindGroupsService.test.js
service/group/findAndUpdateGroupsLocalStorageService.test.js
service/group/groupUpdateService.test.js
service/group/groupUpdateSecretsCryptoService.test.js
service/group/getOrFindGroupsUsersService.test.js
service/local_storage/groupLocalStorage.test.js
controller/group/groupCreateController.test.js
controller/group/groupUpdateController.test.js
controller/group/findMyGroupsController.test.js
controller/group/getOrFindGroupsController.test.js
controller/group/getOrFindGroupsUsersController.test.js
controller/group/updateAllGroupsLocalStorageController.test.js
model/entity/group/update/groupUpdateEntity.test.js
model/entity/group/update/groupUpdatesCollection.test.js
model/entity/group/update/groupUpdateDryRunResultEntity.test.js
model/entity/group/transfer/groupDeleteTransferEntity.test.js
```

---

## 3. Navigation Integration

**Key finding:** Routes, sidebar entries, and role visibility are defined in `passbolt-styleguide`, NOT in this extension repo.

### How Navigation Works

| Aspect | Location | Mechanism |
|--------|----------|-----------|
| **Route definitions** | `passbolt-styleguide` (React Router) | Styleguide's `ExtApp` component handles routing internally |
| **Sidebar entries** | `passbolt-styleguide` | React components render sidebar based on RBAC data |
| **Role visibility** | Extension provides RBAC data; styleguide consumes it | `passbolt.rbacs.find-me` port event |
| **URL matching** | Extension (`parseAppUrlService.js`) | Regex: `^${domain}/?(/app.*)?(#.*)?$` |
| **Admin pages** | Extension (`openAdministrationApiPageService.js`) | Allowlist of admin URLs |
| **Route change tracking** | Extension (`appEvents.js` line 90) | `passbolt.app.route-changed` event |

### URL-Based Routing (External Navigation)

**File:** `src/all/background_page/service/app/parseAppUrlService.js`

Uses regex pattern: `^${escapedDomain}/?(/app.*)?(#.*)?$`

Any URL matching `{trustedDomain}/app/...` is recognized as the main application, including admin pages like `/app/administration/mfa`, `/app/administration/users-directory`, etc.

### Post-Login Redirect Routing

**File:** `src/all/background_page/controller/auth/redirectPostLoginController.js`

```javascript
async exec() {
  const workerUrl = new URL(this.worker.tab.url);
  const redirectTo = workerUrl.searchParams.get("redirect");
  const url = /^\/[A-Z/-9\-]*$/i.test(redirectTo)
    ? `${this.account.domain}${redirectTo}`
    : this.account.domain;
  chrome.tabs.update(this.worker.tab.id, { url });
}
```

### Admin Page Navigation

**File:** `src/all/background_page/service/ui/openAdministrationApiPageService.js`

Allowlisted admin page URLs:

```javascript
const ALLOWED_PAGE_URL = [
  "/app/administration/mfa-policy",
  "/app/administration/mfa",
  "/app/administration/users-directory",
  "/app/administration/self-registration",
  "/app/administration/smtp-settings",
  "/app/administration/email-notification",
  "/app/administration/rbacs",
  "/app/administration/internationalization",
  "/app/administration/healthcheck",
];
```

### Route Change Communication

**File:** `src/all/background_page/event/appEvents.js` (lines 90-101)

```javascript
// Whenever the (React) app changes his route
// @listens passbolt.app.route-changed
// @param path The relative navigated-to path
worker.port.on("passbolt.app.route-changed", async (path) => {
  if (/^\/[A-Z/-9\-]*$/i.test(path)) {
    const appBoostrapWorker = await WorkerService.get("AppBootstrap", worker.tab.id);
    appBoostrapWorker.port.emit("passbolt.app-bootstrap.change-route", path);
  }
});
```

### Role-Based Access Control (RBAC)

#### Level 1: Role Entity (Admin vs User)

The `AccountEntity` stores the user's role name:

**File:** `src/all/background_page/model/entity/account/accountEntity.js`

```javascript
role_name: {
  ...RoleEntity.getSchema().properties.name,
  nullable: true,
}

get roleName() {
  return this._props.role_name;
}
```

Role constants come from `passbolt-styleguide/src/shared/models/entity/role/roleEntity`:
- `ROLE_ADMIN`
- `ROLE_USER`

#### Level 2: RBAC API (Fine-Grained Permissions)

| Service | File |
|---------|------|
| Find RBAC | `service/rbac/findRbacService.js` |
| Get or Find RBAC | `service/rbac/getOrFindRbacService.js` |
| Local Storage | `service/local_storage/rbacLocalStorage.js` |

The UI requests RBAC data via `passbolt.rbacs.find-me` port event.

#### Admin-Only Data Enrichment Example

**File:** `src/all/background_page/model/user/userModel.js`

```javascript
async updateLocalStorage() {
  const contains = { profile: true, gpgkey: false, ... };
  
  // Add is_mfa_enabled contain only for admin role
  if (this.account && this.account.roleName === RoleEntity.ROLE_ADMIN) {
    contains.is_mfa_enabled = true;
    const organizationSettings = await this.organisationSettingsModel.getOrFind();
    if (organizationSettings.isPluginEnabled("metadata")) {
      contains.missing_metadata_key_ids = true;
    }
  }
}
```

### Bootstrap → Full App Flow

```
1. Tab navigates to passbolt app URL
2. TabService.exec → WebNavigationService.exec → PagemodManager.exec
3. AppBootstrapPagemod matches, injects content scripts with portname
4. Content script connects port; PortManager.onPortConnect fires
5. AppBootstrapPagemod.attachEvents only wires PortEvents
6. Content script sends passbolt.port.generate-id for "App"
7. GeneratePortIdController creates new worker in session storage
8. Content script creates new port with that ID and connects
9. AppPagemod.attachEvents wires all 26+ event modules
```

### Summary for Request Management

| Task | File to Modify |
|------|----------------|
| Add admin route to allowlist | `src/all/background_page/service/ui/openAdministrationApiPageService.js` |
| Define routes | `passbolt-styleguide` (React Router config) |
| Add sidebar entries | `passbolt-styleguide` (sidebar component) |
| Add RBAC permissions | `passbolt-styleguide` (RBAC config) + API |

---

## 4. Port Events

### Naming Convention

All event names follow a strict **dot-delimited hierarchical pattern**:

```
passbolt.<domain>.<action>
```

**Rules observed:**
- Always starts with the `passbolt` prefix
- The second segment is the **domain/entity** in **plural** lowercase form (e.g., `resources`, `folders`, `groups`, `users`, `comments`, `tags`)
- The third segment is the **action**, using **kebab-case** for multi-word actions (e.g., `find-details`, `update-local-storage`, `delete-dry-run`)
- Sub-domains use an underscore separator for compound entity relationships: `passbolt.groups_users.get-by-group-id`

### Observed Action Verb Patterns

| Verb Pattern | Meaning | Example |
|---|---|---|
| `create` | Create new entity | `passbolt.resources.create` |
| `update` | Update existing entity | `passbolt.groups.update` |
| `delete` | Delete entity | `passbolt.folders.delete` |
| `delete-dry-run` | Preview deletion impact | `passbolt.groups.delete-dry-run` |
| `find-*` | API fetch (network call) | `passbolt.resources.find-details` |
| `get-*` | Local storage lookup or get-or-find | `passbolt.users.get-all` |
| `get-or-find-*` | Cache-first, then API | `passbolt.users.get-by-ids` |
| `update-local-storage` | Sync API → local storage | `passbolt.resources.update-local-storage` |
| `search-*` | Search with keyword | `passbolt.share.search-aros` |
| `save` | Create-or-update (upsert) | `passbolt.password-policies.save` |

### Payload Pattern

```javascript
// Request (from UI to background):
port.request("passbolt.requests.create", requestDto)
// → generates UUID requestId
// → sends: ["passbolt.requests.create", requestId, requestDto]

// Response (from background to UI):
worker.port.emit(requestId, "SUCCESS", result)  // or
worker.port.emit(requestId, "ERROR", error)
```

### Event File Module Structure

Every event file exports an object with a single `listen` function:

```javascript
import SomeController from "../controller/domain/someController";

const listen = function (worker, apiClientOptions, account) {
  worker.port.on("passbolt.<domain>.<action>", async (requestId, ...payloadArgs) => {
    const controller = new SomeController(worker, requestId, apiClientOptions, account);
    await controller._exec(...payloadArgs);
  });
};

export const SomeEvents = { listen };
```

### Signature Variants for `listen`

| Variant | Used When |
|---------|-----------|
| `listen(worker, apiClientOptions, account)` | Most events (resource, group, folder, share, user, etc.) |
| `listen(worker, apiClientOptions)` | Events that do not need account context (e.g., `commentEvents.js`) |
| `listen(worker)` | Bootstrap/port-only events (e.g., `portEvents.js`) |

### Request/Response Correlation

**Caller Side (Content Script / App):**

```javascript
request(message, ...args) {
  const requestId = uuidv4();                              // Generate unique UUID
  const requestArgs = [message, requestId].concat(args);   // [eventName, requestId, ...payload]

  return new Promise((resolve, reject) => {
    this.once(requestId, (status, ...callbackArgs) => {    // Listen for response on requestId channel
      if (status === "SUCCESS") {
        resolve.apply(null, callbackArgs);
      } else if (status === "ERROR") {
        reject.apply(null, callbackArgs);
      }
    });
    this.emit.apply(this, requestArgs);                    // Send: [eventName, requestId, ...payload]
  });
}
```

**Background Page Side:**

```javascript
// Success:
this.worker.port.emit(this.requestId, "SUCCESS", resultData);

// Error:
this.worker.port.emit(this.requestId, "ERROR", error);
```

### Controller Patterns

#### Pattern A: Controller with `_exec()` wrapper (most common)

```javascript
class ResourceCreateController {
  constructor(worker, requestId, apiClientOptions, account) {
    this.worker = worker;
    this.requestId = requestId;
    // ...setup services...
  }

  async _exec(resourceDto, plaintextDto) {
    try {
      const resource = await this.exec(resourceDto, plaintextDto);
      this.worker.port.emit(this.requestId, "SUCCESS", resource);
    } catch (error) {
      console.error(error);
      this.worker.port.emit(this.requestId, "ERROR", error);
    }
  }

  async exec(resourceDto, plaintextDto) {
    // actual business logic...
    return resourceCreated;
  }
}
```

#### Pattern B: Inline try/catch in event handler (older/simpler pattern)

```javascript
worker.port.on("passbolt.folders.update", async (requestId, folderDto) => {
  try {
    const folderModel = new FolderModel(apiClientOptions, account);
    const folderEntity = await folderModel.update(new FolderEntity(folderDto));
    worker.port.emit(requestId, "SUCCESS", folderEntity);
  } catch (error) {
    worker.port.emit(requestId, "ERROR", error);
  }
});
```

### Constructor Dependency Variations

| Constructor Signature | When Used |
|---|---|
| `(worker, requestId, apiClientOptions, account)` | Full CRUD operations needing API + user context |
| `(worker, requestId, apiClientOptions)` | API operations not tied to a specific account |
| `(worker, requestId, account)` | Local-only operations (e.g., grid settings, passphrase) |
| `(worker, requestId)` | Pure client-side operations (e.g., clipboard, port ID) |

### Recommended Event Names for Request Management

| Event Name | Payload | Response |
|------------|---------|----------|
| `passbolt.requests.create` | `(requestDto)` | `RequestEntity` |
| `passbolt.requests.find-all` | `(contains?, filters?)` | `RequestsCollection` |
| `passbolt.requests.find-one` | `(requestId, contains?)` | `RequestEntity` |
| `passbolt.requests.update` | `(requestId, requestDto)` | `RequestEntity` |
| `passbolt.requests.delete` | `(requestId)` | `void` |
| `passbolt.requests.find-all-admin` | `(contains?, filters?)` | `RequestsCollection` |
| `passbolt.requests.approve` | `(requestId)` | `RequestEntity` |
| `passbolt.requests.reject` | `(requestId, reason?)` | `RequestEntity` |
| `passbolt.requests.update-local-storage` | `()` | `void` |

---

## 5. API Contract

**CONFIRMED BY CODE AND TESTS**

The API contract has been fully investigated in the Passbolt API repository at `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\`.

### Domain Meaning

A **Request** represents a **software installation request** made by an employee. The plugin is described as "Software installation request management."

The workflow is:
1. An authenticated user (employee) creates a request for software installation, providing the application name, optional machine ID, and a reason/justification.
2. An administrator reviews the request and can approve or reject it.
3. If approved, the request can be moved to "in progress" and eventually "completed" when the software is installed.

The request is **NOT** associated with a resource, credential, or access permission. It is a standalone entity representing an employee's need for software.

**Key characteristics:**
- Requests are **user-scoped** - regular users see only their own requests
- Requests are **admin-managed** - only administrators can approve, reject, or update status
- Requests do **not require encryption** - all fields are stored in plaintext
- Requests do **not support soft deletion** - no delete endpoint exists
- Requests have a **well-defined state machine** with 5 statuses and enforced transitions

### Routes

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\config\routes.php`

| # | HTTP Method | URL Pattern | Controller | Action | Auth Required | Admin Only |
|---|-------------|-------------|------------|--------|---------------|------------|
| 1 | `POST` | `/requests.json` | `RequestsCreateController` | `create` | Yes | No |
| 2 | `GET` | `/requests.json` | `RequestsIndexController` | `index` | Yes | No |
| 3 | `GET` | `/requests/{id}.json` | `RequestsViewController` | `view` | Yes | No |
| 4 | `PATCH` | `/requests/{id}.json` | `RequestsUpdateController` | `update` | Yes | **Yes** |

**NOT IMPLEMENTED:** There is no `DELETE` endpoint.

### Request Fields

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Entity\Request.php`

#### Entity Fields

| Field | Type | Nullable | Required on Create | Server-Managed | Description |
|-------|------|----------|-------------------|----------------|-------------|
| `id` | UUID | No | Auto-generated | Yes | Primary key |
| `employee_id` | UUID | No | Auto-set | Yes | FK to `users.id` - the employee who made the request |
| `machine_id` | String(255) | Yes | No | No | Optional machine identifier |
| `application` | String(255) | No | **Yes** | No | Name of the application being requested |
| `reason` | Text | No | **Yes** | No | Reason/justification for the request |
| `status` | String(32) | No | Auto-set | Yes | Current status (default: `pending`) |
| `reviewed_by` | UUID | Yes | Auto-set | Yes | FK to `users.id` - the admin who reviewed |
| `created` | DateTime | No | Auto-managed | Yes | Creation timestamp |
| `modified` | DateTime | No | Auto-managed | Yes | Last modification timestamp |
| `completed_at` | DateTime | Yes | Auto-set | Yes | When the request was completed |

#### Database Schema

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\config\Migrations\20260721120000_V5130CreateRequestsTable.php`

| Column | DB Type | Nullable | Default | Index |
|--------|---------|----------|---------|-------|
| `id` | UUID | No | - | PK |
| `employee_id` | UUID | No | - | Yes |
| `machine_id` | VARCHAR(255) | Yes | NULL | No |
| `application` | VARCHAR(255) | No | - | No |
| `reason` | TEXT | No | - | No |
| `status` | VARCHAR(32) | No | `pending` | Yes |
| `reviewed_by` | UUID | Yes | NULL | Yes |
| `created` | DATETIME | No | - | Yes |
| `modified` | DATETIME | No | - | No |
| `completed_at` | DATETIME | Yes | NULL | No |

#### Associations

| Association | Type | Foreign Key | Target Table | Alias |
|-------------|------|-------------|--------------|-------|
| Employee | `belongsTo` | `employee_id` | `users` | `Employees` |
| Reviewer | `belongsTo` | `reviewed_by` | `users` | `Reviewers` |

#### DTO Whitelists

**Create DTO** (`RequestCreateDto.php`):
- Allowed fields: `machine_id`, `application`, `reason`
- Rejected fields: `id`, `employee_id`, `status`, `reviewed_by`, `completed_at`, `created`, `modified`
- Throws `BadRequestException` if server-managed fields are present

**Update DTO** (`RequestUpdateStatusDto.php`):
- Allowed fields: `status`
- Rejected fields: All other fields
- Validates `status` is a string and is one of `Request::STATUSES`

### Status Lifecycle

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Entity\Request.php`

#### Status Constants

| Constant | Value |
|----------|-------|
| `STATUS_PENDING` | `pending` |
| `STATUS_APPROVED` | `approved` |
| `STATUS_IN_PROGRESS` | `in_progress` |
| `STATUS_COMPLETED` | `completed` |
| `STATUS_REJECTED` | `rejected` |

#### Allowed Transitions

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Service\Requests\RequestsUpdateService.php`

```
                  +--> [approved] --> [in_progress] --> [completed]
                  |
[pending] --------+
                  |
                  +--> [rejected]  (terminal state)
```

| Current Status | Allowed Target Statuses | Terminal State |
|----------------|------------------------|----------------|
| `pending` | `approved`, `rejected` | No |
| `approved` | `in_progress` | No |
| `in_progress` | `completed` | No |
| `completed` | *(none)* | **Yes** |
| `rejected` | *(none)* | **Yes** |

#### Side-Effects per Transition

**CONFIRMED BY TEST**

| Target Status | `reviewed_by` | `completed_at` |
|---------------|---------------|----------------|
| `approved` | Set to current admin's ID | Set to `null` |
| `rejected` | Set to current admin's ID | Set to `null` |
| `in_progress` | Unchanged (preserved) | Set to `null` |
| `completed` | Unchanged (preserved) | Set to `DateTime::now()` |

### Authorization Matrix

**CONFIRMED BY CODE AND TESTS**

| Action | Regular User | Admin | Conditions |
|--------|--------------|-------|------------|
| **Create request** | ✅ Yes | ✅ Yes | Any authenticated user. `employee_id` auto-set to self. Status forced to `pending`. |
| **List requests** | ✅ Own only | ✅ All | Regular users see only requests where `employee_id = self`. Admins see all. |
| **View request** | ✅ Own only | ✅ Any | Regular users can view only their own requests (404 for others). Admins can view any. |
| **Update status** | ❌ No | ✅ Yes | Admin-only. Enforced at both controller (`assertIsAdmin()`) and service (`$uac->assertIsAdmin()`). |
| **Delete request** | ❌ No | ❌ No | **NOT IMPLEMENTED** - No delete endpoint exists. |
| **Cancel request** | ❌ No | ❌ No | **NOT IMPLEMENTED** - No cancel endpoint or status transition exists. |

### Filtering and Pagination

**CONFIRMED BY CODE**

#### Pagination

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Controller\Requests\RequestsIndexController.php`

The index endpoint supports pagination via the `ApiPagination` component:

**Sortable Fields:**
- `Requests.application`
- `Requests.status`
- `Requests.created`
- `Requests.modified`

**Default Sort:** `Requests.created DESC`

#### Contain Options

The API supports eager-loading of associated data:
- `Employees` (the employee/requester)
- `Reviewers` (the admin who reviewed)

These are automatically included in view and index responses.

#### Filter Options

**NOT IMPLEMENTED** - The current API does not expose explicit filter parameters. The only filtering is:
- Automatic scoping of regular users to their own requests (by `employee_id`)
- No query parameters for status, date range, or other filters

### Error Responses

**CONFIRMED BY CODE AND TESTS**

#### HTTP Status Codes

| Code | Meaning | When |
|------|---------|------|
| `200` | Success | Successful create, index, view, update |
| `400` | Bad Request | Invalid UUID, server-managed field in create DTO, invalid status value |
| `401` | Unauthorized | Unauthenticated request |
| `403` | Forbidden | Non-admin attempting update, invalid status transition |
| `404` | Not Found | Request not found, or regular user trying to view another user's request |

### Existing Tests

**CONFIRMED BY TEST**

#### Integration Tests (Controller)

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\TestCase\Controller\Requests\RequestsControllerTest.php`

| Test Method | Scenario | Expected Result |
|-------------|----------|-----------------|
| `testRequestsCreateController_Success` | Authenticated user creates request | 200, `employee_id` = user, `status` = `pending` |
| `testRequestsCreateController_ErrorNotAuthenticated` | Unauthenticated create | 401 |
| `testRequestsCreateController_ErrorServerManagedField` | Send `status` in create body | 400 |
| `testRequestsIndexController_UserSeesOwnRequestsOnly` | Regular user lists with multiple requests | 200, count = 1 (own only) |
| `testRequestsIndexController_AdminSeesAllRequests` | Admin lists requests | 200, count = 2 (all) |
| `testRequestsViewController_UserCannotViewAnotherUserRequest` | User views other's request | 404 |
| `testRequestsViewController_AdminCanViewAnyRequest` | Admin views any request | 200 |
| `testRequestsUpdateController_Success` | Admin approves pending request | 200, `status` = `approved`, `reviewed_by` = admin |
| `testRequestsUpdateController_ErrorNonAdmin` | Regular user updates | 403 |
| `testRequestsUpdateController_ErrorInvalidUuid` | Invalid UUID | 400 |
| `testRequestsViewController_ErrorNotFound` | Non-existent UUID | 404 |

#### Unit Tests (Service)

**Create Service:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\TestCase\Service\Requests\RequestsCreateServiceTest.php`

| Test Method | Scenario | Expected Result |
|-------------|----------|-----------------|
| `testRequestsCreateService_Success` | Valid DTO | Request entity with correct fields |
| `testRequestsCreateService_RejectsServerManagedFields` | DTO with `employee_id`, `status` | BadRequestException |
| `testRequestsCreateService_ValidationError` | Empty required fields | ValidationException |

**Update Service:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\TestCase\Service\Requests\RequestsUpdateServiceTest.php`

| Test Method | Scenario | Expected Result |
|-------------|----------|-----------------|
| `testRequestsUpdateService_SuccessApprovedSetsReviewer` | Approve pending | `reviewed_by` = admin ID |
| `testRequestsUpdateService_SuccessDoesNotOverwriteReviewerAfterApproval` | In-progress after approve | `reviewed_by` unchanged |
| `testRequestsUpdateService_SuccessCompleteSetsCompletedAt` | Complete in-progress | `completed_at` set |
| `testRequestsUpdateService_ErrorNonAdmin` | Non-admin update | ForbiddenException |
| `testRequestsUpdateService_ErrorInvalidTransition` | pending → completed | ForbiddenException |

### UI Capabilities Supported by the Current API

**CONFIRMED BY CODE**

| Capability | Endpoint | Notes |
|------------|----------|-------|
| Create a new request | `POST /requests.json` | Any authenticated user |
| View list of own requests | `GET /requests.json` | Regular users see only own |
| View all requests (admin) | `GET /requests.json` | Admins see all |
| View request details | `GET /requests/{id}.json` | With Employee and Reviewer data |
| Approve a pending request | `PATCH /requests/{id}.json` | Admin only, `pending → approved` |
| Reject a pending request | `PATCH /requests/{id}.json` | Admin only, `pending → rejected` |
| Start processing (in_progress) | `PATCH /requests/{id}.json` | Admin only, `approved → in_progress` |
| Complete a request | `PATCH /requests/{id}.json` | Admin only, `in_progress → completed` |
| Sort by application | `GET /requests.json` | Via `sortby=Requests.application` |
| Sort by status | `GET /requests.json` | Via `sortby=Requests.status` |
| Sort by created date | `GET /requests.json` | Via `sortby=Requests.created` |
| Sort by modified date | `GET /requests.json` | Via `sortby=Requests.modified` |
| Pagination | `GET /requests.json` | Via `page` and `limit` parameters |

### UI Capabilities Not Supported by the Current API

**NOT IMPLEMENTED**

| Capability | Status | Notes |
|------------|--------|-------|
| Cancel a request (user) | ❌ Not implemented | No cancel endpoint or status transition |
| Delete a request | ❌ Not implemented | No delete endpoint |
| Update request details | ❌ Not implemented | Only status can be updated |
| Filter by status | ❌ Not implemented | No query parameter for status filter |
| Filter by date range | ❌ Not implemented | No date range filter |
| Filter by requester | ❌ Not implemented | Admin cannot filter by employee |
| Search by application name | ❌ Not implemented | No search parameter |
| Bulk approve/reject | ❌ Not implemented | Only single request updates |
| Rejection reason | ❌ Not implemented | No `rejection_reason` field |
| Request expiry | ❌ Not implemented | No expiration mechanism |
| Notifications | ❌ Not implemented | No event/notification system |
| Real-time updates | ❌ Not implemented | No WebSocket or polling mechanism |
| Export requests | ❌ Not implemented | No export endpoint

---

## 6. Required New Files

### Browser Extension Repository (`passbolt_browser_extension`)

#### API Service Layer

```
src/all/background_page/service/api/request/requestApiService.js
src/all/background_page/service/api/request/requestApiService.test.js
```

#### Domain Services Layer

```
src/all/background_page/service/request/createRequestService.js
src/all/background_page/service/request/createRequestService.test.js
src/all/background_page/service/request/findRequestsService.js
src/all/background_page/service/request/findRequestsService.test.js
src/all/background_page/service/request/getOrFindRequestsService.js
src/all/background_page/service/request/getOrFindRequestsService.test.js
src/all/background_page/service/request/findAndUpdateRequestsLocalStorageService.js
src/all/background_page/service/request/findAndUpdateRequestsLocalStorageService.test.js
src/all/background_page/service/request/updateRequestStatusService.js
src/all/background_page/service/request/updateRequestStatusService.test.js
```

**NOT NEEDED:** `deleteRequestService.js` - API does not support deletion.

#### Local Storage Layer

```
src/all/background_page/service/local_storage/requestLocalStorage.js
src/all/background_page/service/local_storage/requestLocalStorage.test.js
```

#### Model Layer

```
src/all/background_page/model/request/requestModel.js
src/all/background_page/model/request/requestModel.test.js
```

#### Entity Layer

```
src/all/background_page/model/entity/request/requestEntity.js
src/all/background_page/model/entity/request/requestEntity.test.js
src/all/background_page/model/entity/request/requestsCollection.js
src/all/background_page/model/entity/request/requestsCollection.test.js
```

#### Controller Layer

```
src/all/background_page/controller/request/requestCreateController.js
src/all/background_page/controller/request/requestCreateController.test.js
src/all/background_page/controller/request/requestUpdateStatusController.js
src/all/background_page/controller/request/requestUpdateStatusController.test.js
src/all/background_page/controller/request/findRequestDetailsController.js
src/all/background_page/controller/request/findRequestDetailsController.test.js
src/all/background_page/controller/request/getOrFindRequestsController.js
src/all/background_page/controller/request/getOrFindRequestsController.test.js
src/all/background_page/controller/request/updateAllRequestsLocalStorageController.js
src/all/background_page/controller/request/updateAllRequestsLocalStorageController.test.js
```

**NOT NEEDED:** `requestDeleteController.js` - API does not support deletion.
**NOTE:** `approveRequestController.js` and `rejectRequestController.js` are consolidated into `requestUpdateStatusController.js` since the API uses a single `PATCH` endpoint with a `status` field.

#### Events Layer

```
src/all/background_page/event/requestEvents.js
src/all/background_page/event/requestEvents.test.js
```

### Recommended Browser Extension Events

**CONFIRMED BY API CONTRACT**

Based on the confirmed API endpoints and behaviors, here are the recommended port events:

#### User Events

| Event Name | Payload | Response | API Endpoint |
|------------|---------|----------|--------------|
| `passbolt.requests.create` | `{ machine_id?, application, reason }` | `RequestEntity` | `POST /requests.json` |
| `passbolt.requests.find-all` | `{ contains?, page?, limit?, sortby? }` | `RequestsCollection` | `GET /requests.json` |
| `passbolt.requests.find-one` | `(requestId, contains?)` | `RequestEntity` | `GET /requests/{id}.json` |
| `passbolt.requests.update-local-storage` | `()` | `void` | Sync API → local storage |

#### Admin Events

| Event Name | Payload | Response | API Endpoint |
|------------|---------|----------|--------------|
| `passbolt.requests.update-status` | `(requestId, status)` | `RequestEntity` | `PATCH /requests/{id}.json` |

**Status values for `update-status`:**
- `approved` - Approve a pending request
- `rejected` - Reject a pending request
- `in_progress` - Mark approved request as in progress
- `completed` - Mark in-progress request as completed

**NOTES:**
- The `find-all` event works for both users and admins since the API automatically scopes results based on the user's role
- The `reject` action does not support a rejection reason (API does not have this field)
- The API uses a single `PATCH` endpoint with a `status` field, so separate approve/reject events are not needed

### Styleguide Repository (`passbolt-styleguide`)

#### Shared Entities/Models

```
src/shared/models/entity/request/requestEntity.js
src/shared/models/entity/request/requestsCollection.js
```

#### React Components (examples)

```
src/react-extension/components/Request/RequestListPage.js
src/react-extension/components/Request/RequestDetailsPage.js
src/react-extension/components/Request/RequestCreateDialog.js
src/react-extension/components/Request/RequestApproveDialog.js
src/react-extension/components/Request/RequestRejectDialog.js
src/react-extension/components/Administration/RequestManagement/RequestManagementPage.js
```

---

## 7. Required Modified Files

### Browser Extension Repository

| File | Change | Lines |
|------|--------|-------|
| `src/all/background_page/pagemod/appPagemod.js` | Add `RequestEvents` import and add to `events` array | Lines 16-45 (import), 59-88 (array) |
| `src/all/background_page/service/ui/openAdministrationApiPageService.js` | Add `/app/administration/requests` to `ALLOWED_PAGE_URL` | Lines 22-32 |

### Styleguide Repository

| File | Change |
|------|--------|
| Router configuration | Add routes for `/app/requests` and `/app/administration/requests` |
| Sidebar configuration | Add "Requests" entry with role visibility |
| Admin sidebar | Add "Request Management" entry for admin users |

---

## 8. Test Plan

### Component Tests (Styleguide)

| Test | Description |
|------|-------------|
| `RequestListPage.test.js` | Renders list, handles pagination, filters by status |
| `RequestDetailsPage.test.js` | Shows request details, status, actions |
| `RequestCreateDialog.test.js` | Form validation, submission |
| `RequestApproveDialog.test.js` | Confirmation dialog |
| `RequestRejectDialog.test.js` | Rejection reason form |

### Controller Tests (Extension)

| Test | Description |
|------|-------------|
| `requestCreateController.test.js` | Creates request, emits SUCCESS/ERROR |
| `requestUpdateController.test.js` | Updates request, handles not found |
| `requestDeleteController.test.js` | Deletes request, handles permissions |
| `findRequestDetailsController.test.js` | Fetches request details |
| `getOrFindRequestsController.test.js` | Cache-first retrieval |
| `approveRequestController.test.js` | Approves pending request |
| `rejectRequestController.test.js` | Rejects with reason |

### Service Tests (Extension)

| Test | Description |
|------|-------------|
| `requestApiService.test.js` | CRUD operations, error handling |
| `createRequestService.test.js` | Business logic, local storage sync |
| `findRequestsService.test.js` | API calls, collection construction |
| `getOrFindRequestsService.test.js` | Cache-first pattern |
| `updateRequestService.test.js` | Update logic |
| `deleteRequestService.test.js` | Delete logic |
| `approveRequestService.test.js` | Status transition |
| `rejectRequestService.test.js` | Status transition with reason |
| `requestLocalStorage.test.js` | Storage operations |

### Entity Tests (Extension)

| Test | Description |
|------|-------------|
| `requestEntity.test.js` | Schema validation, constructors |
| `requestsCollection.test.js` | Collection operations |

### Integration Tests

| Test | Description |
|------|-------------|
| End-to-end create flow | UI → port event → controller → service → API |
| End-to-end approve flow | Admin UI → port event → controller → service → API |
| Local storage sync | API → local storage → UI refresh |
| Error handling | API errors → controller → UI error display |

---

## 9. Risks and Unresolved Questions

### Critical (Resolved)

| Risk/Question | Impact | Status |
|---------------|--------|--------|
| **API contract unknown** | Cannot define entity schema, statuses, transitions | ✅ RESOLVED - See API Contract section |
| **Request type unknown** | Is it for resources, access, credentials, or generic? | ✅ RESOLVED - Software installation requests |
| **Authorization model unknown** | Which endpoints are admin-only vs user-accessible? | ✅ RESOLVED - See Authorization Matrix |
| **Status transitions unknown** | Cannot implement approve/reject/cancel logic | ✅ RESOLVED - See Status Lifecycle |
| **Rejection reason support unknown** | Cannot implement reject UI | ✅ RESOLVED - NOT SUPPORTED by API |

### Medium (Design Decisions Needed)

| Risk/Question | Impact | Status |
|---------------|--------|--------|
| **Local storage caching** | Should requests be cached? What's the sync strategy? | ⚠️ NEEDS DECISION |
| **Real-time updates** | Should admin see new requests via polling/websocket? | ⚠️ NEEDS DECISION - API has no WebSocket support |
| **Pagination** | Does API support it? How to handle large request lists? | ✅ RESOLVED - API supports pagination with sortable fields |
| **Request expiry** | Do requests expire? What's the timeout? | ✅ RESOLVED - No expiration mechanism exists |
| **Batch operations** | Can admin approve/reject multiple requests? | ✅ RESOLVED - NOT SUPPORTED by API |

### Low (Can Resolve During Implementation)

| Risk/Question | Impact | Status |
|---------------|--------|--------|
| **Styleguide version** | May need to update styleguide dependency | ⚠️ LOW RISK |
| **RBAC integration** | Does request management need fine-grained permissions? | ✅ RESOLVED - Uses basic admin/user role only |
| **Notification** | Should users be notified of status changes? | ⚠️ NEEDS DECISION - API has no notification system |
| **Audit logging** | Should request actions be logged? | ⚠️ NEEDS DECISION - API has no audit logging for requests |
| **Feature flag** | Should the extension handle the `requests.enabled` flag? | ⚠️ NEEDS DECISION |

---

## 10. Recommended Implementation Sequence

### Phase 1: API Investigation ✅ COMPLETE

1. ✅ Obtain Passbolt API documentation or repository access
2. ✅ Document `/requests.json` contract: fields, statuses, transitions, auth rules
3. ✅ Confirm request type and entity relationships
4. ✅ Design `RequestEntity` schema

**Deliverables:**
- ✅ API contract documentation (`REQUEST_API_CONTRACT.md`)
- ✅ `RequestEntity` schema definition (10 fields, 5 statuses)
- ✅ Status transition diagram (pending → approved/rejected → in_progress → completed)

### Phase 2: Backend Layer (3-4 days)

1. Create `RequestEntity` and `RequestsCollection` in styleguide
2. Create `requestApiService.js` in extension
3. Create domain services (create, find, update, delete, approve, reject)
4. Create `requestLocalStorage.js`
5. Create `requestModel.js`
6. Write unit tests for all services

**Deliverables:**
- API service with full CRUD operations
- Domain services with business logic
- Local storage service
- Entity and collection classes
- Unit tests (90%+ coverage)

### Phase 3: Controller & Events Layer (2-3 days)

1. Create controllers for each operation
2. Create `requestEvents.js`
3. Register events in `appPagemod.js`
4. Write controller and event tests

**Deliverables:**
- Controllers for all operations
- Event module with port handlers
- Pagemod registration
- Controller tests

### Phase 4: UI Layer (3-5 days)

1. Create request list page in styleguide
2. Create request details page
3. Create create/edit dialogs
4. Create admin management page
5. Add routes and sidebar entries
6. Write component tests

**Deliverables:**
- Request list page (user view)
- Request details page
- Create request dialog
- Admin management page
- Approve/reject dialogs
- Component tests

### Phase 5: Integration & Polish (2-3 days)

1. End-to-end testing
2. Error handling refinement
3. Loading states and edge cases
4. Documentation

**Deliverables:**
- Integration tests
- Error handling
- Loading states
- User documentation

### Total Estimated Effort: 11-17 days

---

## Appendix A: Key File References

### Extension Architecture Files

| File | Path |
|------|------|
| Background entry point | `src/all/background_page/index.js` |
| Pagemod manager | `src/all/background_page/pagemod/pagemodManager.js` |
| App pagemod | `src/all/background_page/pagemod/appPagemod.js` |
| Port SDK | `src/all/background_page/sdk/port.js` |
| Port manager | `src/all/background_page/sdk/port/portManager.js` |
| AbstractService (local) | `src/all/background_page/service/api/abstract/abstractService.js` |
| BuildApiClientOptionsService | `src/all/background_page/service/account/buildApiClientOptionsService.js` |
| ParseAppUrlService | `src/all/background_page/service/app/parseAppUrlService.js` |
| OpenAdministrationApiPageService | `src/all/background_page/service/ui/openAdministrationApiPageService.js` |
| AppEvents | `src/all/background_page/event/appEvents.js` |

### Styleguide Integration Points

| Import Path | Purpose |
|-------------|---------|
| `passbolt-styleguide/src/react-extension/ExtApp` | Main app UI |
| `passbolt-styleguide/src/react-extension/ExtBootstrapApp` | Bootstrap app |
| `passbolt-styleguide/src/shared/models/entity/role/roleEntity` | Role constants |
| `passbolt-styleguide/src/shared/lib/apiClient/apiClient` | API client |
| `passbolt-styleguide/src/shared/lib/apiClient/apiClientOptions` | API client options |
| `passbolt-styleguide/src/shared/services/api/abstract/abstractService` | Abstract service base |

---

## Appendix B: Event Registration Pattern

### How Events Are Registered in Pagemods

**File:** `src/all/background_page/pagemod/appPagemod.js`

```javascript
// Lines 16-45: Import all event modules
import { AppEvents } from "../event/appEvents";
import { ConfigEvents } from "../event/configEvents";
import { AuthEvents } from "../event/authEvents";
import { FolderEvents } from "../event/folderEvents";
import { ResourceEvents } from "../event/resourceEvents";
// ... 20+ more imports

// Lines 59-88: List all event modules in get events()
get events() {
  return [
    ConfigEvents,
    AppEvents,
    AuthEvents,
    FolderEvents,
    ResourceEvents,
    ResourceTypeEvents,
    RoleEvents,
    KeyringEvents,
    SecretEvents,
    OrganizationSettingsEvents,
    ShareEvents,
    UserEvents,
    GroupEvents,
    CommentEvents,
    ImportResourcesEvents,
    ExportResourcesEvents,
    ActionLogEvents,
    MultiFactorAuthenticationEvents,
    ThemeEvents,
    LocaleEvents,
    MobileEvents,
    PownedPasswordEvents,
    MfaEvents,
    RememberMeEvents,
    PermissionEvents,
    AccountEvents,
  ];
}

// Lines 97-129: attachEvents() method
async attachEvents(port) {
  const tab = port._port.sender.tab;
  const account = await GetActiveAccountService.get({ role: true });
  const apiClientOptions = BuildApiClientOptionsService.buildFromAccount(account);
  
  for (const event of this.events) {
    event.listen({ port, tab }, apiClientOptions, account);
  }
}
```

### To Add RequestEvents

1. Add import at top:
   ```javascript
   import { RequestEvents } from "../event/requestEvents";
   ```

2. Add to `events` array:
   ```javascript
   get events() {
     return [
       // ... existing events ...
       RequestEvents,
     ];
   }
   ```

---

## Appendix C: Controller Template

```javascript
import { RequestEntity } from "passbolt-styleguide/src/shared/models/entity/request/requestEntity";
import CreateRequestService from "../service/request/createRequestService";
import GetPassphraseService from "../service/passphrase/getPassphraseService";
import ProgressService from "../service/progress/progressService";

class RequestCreateController {
  /**
   * RequestCreateController constructor
   * @param {Worker} worker
   * @param {string} requestId
   * @param {ApiClientOptions} apiClientOptions
   * @param {AccountEntity} account
   */
  constructor(worker, requestId, apiClientOptions, account) {
    this.worker = worker;
    this.requestId = requestId;
    this.progressService = new ProgressService(this.worker, i18n.t("Creating request"));
    this.createRequestService = new CreateRequestService(account, apiClientOptions, this.progressService);
    this.getPassphraseService = new GetPassphraseService(account);
  }

  /**
   * Wrapper of exec to catch errors as expected by the content code
   * @param {Object} requestDto
   * @return {Promise<void>}
   */
  async _exec(requestDto) {
    try {
      const result = await this.exec(requestDto);
      this.worker.port.emit(this.requestId, "SUCCESS", result);
    } catch (error) {
      console.error(error);
      this.worker.port.emit(this.requestId, "ERROR", error);
    }
  }

  /**
   * Create a new request
   * @param {Object} requestDto
   * @return {Promise<RequestEntity>}
   */
  async exec(requestDto) {
    const requestEntity = new RequestEntity(requestDto);
    return this.createRequestService.create(requestEntity);
  }
}

export default RequestCreateController;
```

---

## Appendix D: API Service Template

```javascript
import { AbstractService } from "passbolt-styleguide/src/shared/services/api/abstract/abstractService";

const RESOURCE_NAME = "requests";

class RequestApiService extends AbstractService {
  /**
   * RequestApiService constructor
   * @param {ApiClientOptions} apiClientOptions
   */
  constructor(apiClientOptions) {
    super(apiClientOptions, RequestApiService.RESOURCE_NAME);
  }

  /**
   * Get the resource name
   * @returns {string}
   */
  static get RESOURCE_NAME() {
    return RESOURCE_NAME;
  }

  /**
   * Get supported contain options
   * @returns {string[]}
   */
  static getSupportedContainOptions() {
    return ["user", "creator"];
  }

  /**
   * Get supported filter options
   * @returns {string[]}
   */
  static getSupportedFiltersOptions() {
    return ["status", "requester_id", "search"];
  }

  /**
   * Find all requests
   * @param {Object} [contains]
   * @param {Object} [filters]
   * @returns {Promise<PassboltResponseEntity>}
   */
  async findAll(contains, filters) {
    const containsOptions = this.formatContainOptions(contains, RequestApiService.getSupportedContainOptions());
    const filterOptions = this.formatFilterOptions(filters, RequestApiService.getSupportedFiltersOptions());
    const options = { ...containsOptions, ...filterOptions };
    const response = await this.apiClient.findAll(options);
    return new PassboltResponseEntity(response);
  }

  /**
   * Get a request by id
   * @param {string} id
   * @param {Object} [contains]
   * @returns {Promise<Object>}
   */
  async get(id, contains) {
    this.assertValidId(id);
    const containsOptions = this.formatContainOptions(contains, RequestApiService.getSupportedContainOptions());
    const response = await this.apiClient.get(id, containsOptions);
    return response.body;
  }

  /**
   * Create a request
   * @param {Object} data
   * @param {Object} [contains]
   * @returns {Promise<Object>}
   */
  async create(data, contains) {
    this.assertNonEmptyData(data);
    const containsOptions = this.formatContainOptions(contains, RequestApiService.getSupportedContainOptions());
    const response = await this.apiClient.create(data, containsOptions);
    return response.body;
  }

  /**
   * Update a request status (admin only)
   * @param {string} id
   * @param {Object} data - { status: "approved"|"rejected"|"in_progress"|"completed" }
   * @param {Object} [contains]
   * @returns {Promise<Object>}
   */
  async updateStatus(id, data, contains) {
    this.assertValidId(id);
    this.assertNonEmptyData(data);
    const containsOptions = this.formatContainOptions(contains, RequestApiService.getSupportedContainOptions());
    const response = await this.apiClient.update(id, data, containsOptions);
    return response.body;
  }
}

export default RequestApiService;
```

---

**Document Status:** Investigation complete. API contract fully confirmed from Passbolt API repository.

**Next Steps:**
1. ✅ API documentation obtained and contract confirmed
2. ✅ Critical unknowns resolved (entity fields, statuses, transitions, auth rules)
3. Begin implementation following the recommended sequence
