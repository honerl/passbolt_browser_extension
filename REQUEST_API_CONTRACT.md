# Request API Contract

## Table of Contents

- [Domain Meaning](#domain-meaning)
- [Routes](#routes)
- [Request Fields](#request-fields)
- [Status Lifecycle](#status-lifecycle)
- [Authorization Matrix](#authorization-matrix)
- [Filtering and Pagination](#filtering-and-pagination)
- [Error Responses](#error-responses)
- [Existing Tests](#existing-tests)
- [UI Capabilities Supported by the Current API](#ui-capabilities-supported-by-the-current-api)
- [UI Capabilities Not Supported by the Current API](#ui-capabilities-not-supported-by-the-current-api)
- [Recommended Browser Extension Events](#recommended-browser-extension-events)
- [Remaining Questions](#remaining-questions)

---

## Domain Meaning

**CONFIRMED BY CODE**

A **Request** represents a **software installation request** made by an employee. The plugin is described as "Software installation request management" in `RequestsPlugin.php`.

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

---

## Routes

**CONFIRMED BY CODE**

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\config\routes.php`

| # | HTTP Method | URL Pattern | Controller | Action | Auth Required | Admin Only |
|---|-------------|-------------|------------|--------|---------------|------------|
| 1 | `POST` | `/requests.json` | `RequestsCreateController` | `create` | Yes | No |
| 2 | `GET` | `/requests.json` | `RequestsIndexController` | `index` | Yes | No |
| 3 | `GET` | `/requests/{id}.json` | `RequestsViewController` | `view` | Yes | No |
| 4 | `PATCH` | `/requests/{id}.json` | `RequestsUpdateController` | `update` | Yes | **Yes** |

**NOT IMPLEMENTED:** There is no `DELETE` endpoint.

---

## Request Fields

**CONFIRMED BY CODE**

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Entity\Request.php`

### Entity Fields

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

### Database Schema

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

### Associations

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Table\RequestsTable.php`

| Association | Type | Foreign Key | Target Table | Alias |
|-------------|------|-------------|--------------|-------|
| Employee | `belongsTo` | `employee_id` | `users` | `Employees` |
| Reviewer | `belongsTo` | `reviewed_by` | `users` | `Reviewers` |

### DTO Whitelists

**Create DTO** (`RequestCreateDto.php`):
- Allowed fields: `machine_id`, `application`, `reason`
- Rejected fields: `id`, `employee_id`, `status`, `reviewed_by`, `completed_at`, `created`, `modified`
- Throws `BadRequestException` if server-managed fields are present

**Update DTO** (`RequestUpdateStatusDto.php`):
- Allowed fields: `status`
- Rejected fields: All other fields
- Validates `status` is a string and is one of `Request::STATUSES`

### Validation Rules

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Table\RequestsTable.php`

| Field | Rules |
|-------|-------|
| `id` | UUID; optional on create |
| `employee_id` | UUID; required on create; not empty; must exist in `users` table |
| `machine_id` | UTF-8 extended; max 255 chars; optional |
| `application` | UTF-8 extended; max 255 chars; required on create; not empty |
| `reason` | UTF-8 extended; required on create; not empty |
| `status` | ASCII; max 32 chars; required; not empty; must be in `Request::STATUSES` |
| `reviewed_by` | UUID; optional; must exist in `users` table if provided |
| `completed_at` | DateTime (ymd format); optional |

---

## Status Lifecycle

**CONFIRMED BY CODE**

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Entity\Request.php`

### Status Constants

| Constant | Value |
|----------|-------|
| `STATUS_PENDING` | `pending` |
| `STATUS_APPROVED` | `approved` |
| `STATUS_IN_PROGRESS` | `in_progress` |
| `STATUS_COMPLETED` | `completed` |
| `STATUS_REJECTED` | `rejected` |

### Allowed Transitions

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

### Side-Effects per Transition

**CONFIRMED BY TEST**

| Target Status | `reviewed_by` | `completed_at` |
|---------------|---------------|----------------|
| `approved` | Set to current admin's ID | Set to `null` |
| `rejected` | Set to current admin's ID | Set to `null` |
| `in_progress` | Unchanged (preserved) | Set to `null` |
| `completed` | Unchanged (preserved) | Set to `DateTime::now()` |

**CONFIRMED BY TEST:** The test `testRequestsUpdateService_SuccessDoesNotOverwriteReviewerAfterApproval` confirms that `reviewed_by` is not overwritten on subsequent transitions after the initial approve/reject.

---

## Authorization Matrix

**CONFIRMED BY CODE AND TESTS**

| Action | Regular User | Admin | Conditions |
|--------|--------------|-------|------------|
| **Create request** | ✅ Yes | ✅ Yes | Any authenticated user. `employee_id` auto-set to self. Status forced to `pending`. |
| **List requests** | ✅ Own only | ✅ All | Regular users see only requests where `employee_id = self`. Admins see all. |
| **View request** | ✅ Own only | ✅ Any | Regular users can view only their own requests (404 for others). Admins can view any. |
| **Update status** | ❌ No | ✅ Yes | Admin-only. Enforced at both controller (`assertIsAdmin()`) and service (`$uac->assertIsAdmin()`). |
| **Delete request** | ❌ No | ❌ No | **NOT IMPLEMENTED** - No delete endpoint exists. |
| **Cancel request** | ❌ No | ❌ No | **NOT IMPLEMENTED** - No cancel endpoint or status transition exists. |

### Authorization Enforcement Points

| Endpoint | Controller Level | Service Level |
|----------|------------------|---------------|
| `POST /requests.json` | Authentication middleware | DTO whitelist (rejects server-managed fields) |
| `GET /requests.json` | Authentication middleware | `RequestsIndexService::find()` filters by `employee_id` for non-admins |
| `GET /requests/{id}.json` | Authentication middleware | `RequestsViewService::get()` filters by `employee_id` for non-admins |
| `PATCH /requests/{id}.json` | `$this->User->assertIsAdmin()` | `$uac->assertIsAdmin()` |

---

## Filtering and Pagination

**CONFIRMED BY CODE**

### Pagination

**File:** `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Controller\Requests\RequestsIndexController.php`

The index endpoint supports pagination via the `ApiPagination` component:

```php
public array $paginate = [
    'sortableFields' => [
        'Requests.application',
        'Requests.status',
        'Requests.created',
        'Requests.modified',
    ],
    'order' => [
        'Requests.created' => 'desc',
    ],
];
```

**Sortable Fields:**
- `Requests.application`
- `Requests.status`
- `Requests.created`
- `Requests.modified`

**Default Sort:** `Requests.created DESC`

### Contain Options

**CONFIRMED BY CODE**

The API supports eager-loading of associated data:
- `Employees` (the employee/requester)
- `Reviewers` (the admin who reviewed)

These are automatically included in view and index responses.

### Filter Options

**NOT IMPLEMENTED** - The current API does not expose explicit filter parameters. The only filtering is:
- Automatic scoping of regular users to their own requests (by `employee_id`)
- No query parameters for status, date range, or other filters

---

## Error Responses

**CONFIRMED BY CODE AND TESTS**

### HTTP Status Codes

| Code | Meaning | When |
|------|---------|------|
| `200` | Success | Successful create, index, view, update |
| `400` | Bad Request | Invalid UUID, server-managed field in create DTO, invalid status value |
| `401` | Unauthorized | Unauthenticated request |
| `403` | Forbidden | Non-admin attempting update, invalid status transition |
| `404` | Not Found | Request not found, or regular user trying to view another user's request |

### Error Response Format

```json
{
  "header": {
    "status": 400,
    "message": "Bad Request"
  },
  "body": {
    "errors": {
      "field_name": ["Validation error message"]
    }
  }
}
```

### Specific Error Scenarios

| Scenario | HTTP Code | Error Message |
|----------|-----------|---------------|
| Unauthenticated request | 401 | Authentication required |
| Invalid UUID format | 400 | "The UUID is not valid." |
| Server-managed field in create | 400 | "The request data contains invalid fields." |
| Missing required fields | 400 | Validation errors for each field |
| Non-admin update attempt | 403 | Forbidden |
| Invalid status transition | 403 | "This status transition is not allowed." |
| Request not found | 404 | Record not found |
| User viewing another's request | 404 | Record not found (scoped) |

---

## Existing Tests

**CONFIRMED BY TEST**

### Integration Tests (Controller)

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

### Unit Tests (Service)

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

### Test Coverage Gaps

| Gap | Description |
|-----|-------------|
| Reject transition | No test for `pending → rejected` |
| View service unit test | No `RequestsViewServiceTest.php` |
| Index service unit test | No `RequestsIndexServiceTest.php` |
| Pagination | No test for pagination or sorting |
| Update DTO validation | No test for invalid status values in update |
| Non-existent ID update | No test for updating non-existent request |

---

## UI Capabilities Supported by the Current API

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

---

## UI Capabilities Not Supported by the Current API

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
| Export requests | ❌ Not implemented | No export endpoint |

---

## Recommended Browser Extension Events

**CONFIRMED BY API CONTRACT**

Based on the confirmed API endpoints and behaviors, here are the recommended port events:

### User Events

| Event Name | Payload | Response | API Endpoint |
|------------|---------|----------|--------------|
| `passbolt.requests.create` | `{ machine_id?, application, reason }` | `RequestEntity` | `POST /requests.json` |
| `passbolt.requests.find-all` | `{ contains?, page?, limit?, sortby? }` | `RequestsCollection` | `GET /requests.json` |
| `passbolt.requests.find-one` | `(requestId, contains?)` | `RequestEntity` | `GET /requests/{id}.json` |
| `passbolt.requests.update-local-storage` | `()` | `void` | Sync API → local storage |

### Admin Events

| Event Name | Payload | Response | API Endpoint |
|------------|---------|----------|--------------|
| `passbolt.requests.approve` | `(requestId)` | `RequestEntity` | `PATCH /requests/{id}.json` `{ status: "approved" }` |
| `passbolt.requests.reject` | `(requestId)` | `RequestEntity` | `PATCH /requests/{id}.json` `{ status: "rejected" }` |
| `passbolt.requests.mark-in-progress` | `(requestId)` | `RequestEntity` | `PATCH /requests/{id}.json` `{ status: "in_progress" }` |
| `passbolt.requests.complete` | `(requestId)` | `RequestEntity` | `PATCH /requests/{id}.json` `{ status: "completed" }` |

### Notes

- The `find-all` event works for both users and admins since the API automatically scopes results based on the user's role
- The `reject` event does not support a rejection reason (API does not have this field)
- The `approve`, `reject`, `mark-in-progress`, and `complete` events could be consolidated into a single `passbolt.requests.update-status` event that takes a `status` parameter

---

## Remaining Questions

### Critical (Must Resolve Before Implementation)

| Question | Impact | Status |
|----------|--------|--------|
| **Should the browser extension support request cancellation?** | The API does not support cancellation. If needed, a new API endpoint would be required. | ❓ UNRESOLVED |
| **Should the browser extension support rejection reasons?** | The API does not have a `rejection_reason` field. If needed, a schema migration would be required. | ❓ UNRESOLVED |
| **Should the browser extension support filtering by status?** | The API does not expose status filtering. If needed, a new query parameter would be required. | ❓ UNRESOLVED |
| **Should the browser extension support request deletion?** | The API does not support deletion. If needed, a new API endpoint would be required. | ❓ UNRESOLVED |
| **What is the expected UI layout?** | Does the user want a dedicated "Requests" page, or should requests be integrated into an existing page? | ❓ UNRESOLVED |
| **Where should the admin management page live?** | Under `/app/administration/requests` or `/app/requests` with admin view? | ❓ UNRESOLVED |

### Medium (Design Decisions Needed)

| Question | Impact | Status |
|----------|--------|--------|
| **Should requests be cached in local storage?** | Affects performance and offline behavior | ⚠️ NEEDS DECISION |
| **Should the extension show real-time updates?** | API does not support WebSocket; would need polling | ⚠️ NEEDS DECISION |
| **Should the extension support pagination in the UI?** | API supports pagination; UI needs to handle it | ⚠️ NEEDS DECISION |
| **Should the extension show Employee and Reviewer details?** | API returns these associations; UI needs to render them | ⚠️ NEEDS DECISION |
| **Should the extension support sorting in the UI?** | API supports sorting by 4 fields | ⚠️ NEEDS DECISION |

### Low (Can Resolve During Implementation)

| Question | Impact | Status |
|----------|--------|--------|
| **What is the styleguide version requirement?** | May need to update dependency | ⚠️ LOW RISK |
| **Should the extension handle the `requests.enabled` feature flag?** | Plugin is feature-flagged in the API | ⚠️ NEEDS DECISION |
| **Should the extension log request actions for audit?** | API does not have audit logging for requests | ⚠️ NEEDS DECISION |
| **Should the extension support bulk operations?** | API does not support bulk operations | ⚠️ NEEDS DECISION |

---

## Appendix: File References

### API Repository Files

| File | Path |
|------|------|
| Plugin entry | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\RequestsPlugin.php` |
| Routes | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\config\routes.php` |
| Create controller | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Controller\Requests\RequestsCreateController.php` |
| Index controller | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Controller\Requests\RequestsIndexController.php` |
| View controller | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Controller\Requests\RequestsViewController.php` |
| Update controller | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Controller\Requests\RequestsUpdateController.php` |
| Create service | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Service\Requests\RequestsCreateService.php` |
| Index service | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Service\Requests\RequestsIndexService.php` |
| View service | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Service\Requests\RequestsViewService.php` |
| Update service | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Service\Requests\RequestsUpdateService.php` |
| Entity | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Entity\Request.php` |
| Table | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Table\RequestsTable.php` |
| Create DTO | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Dto\RequestCreateDto.php` |
| Update DTO | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\src\Model\Dto\RequestUpdateStatusDto.php` |
| Migration | `C:\Users\echavez\Projects\Passbolt\passbolt_api\config\Migrations\20260721120000_V5130CreateRequestsTable.php` |
| Test factory | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\Factory\RequestFactory.php` |
| Controller tests | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\TestCase\Controller\Requests\RequestsControllerTest.php` |
| Create service tests | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\TestCase\Service\Requests\RequestsCreateServiceTest.php` |
| Update service tests | `C:\Users\echavez\Projects\Passbolt\passbolt_api\plugins\PassboltCe\Requests\tests\TestCase\Service\Requests\RequestsUpdateServiceTest.php` |

---

**Document Status:** Investigation complete. All findings are CONFIRMED BY CODE or CONFIRMED BY TEST unless otherwise noted.

**Next Steps:**
1. Resolve remaining questions (especially rejection reason, cancellation, and filtering)
2. Update `REQUEST_MANAGEMENT_INVESTIGATION.md` with confirmed API contract
3. Begin implementation following the recommended sequence
