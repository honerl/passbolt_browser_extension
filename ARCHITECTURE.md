# Passbolt Browser Extension - Architecture Documentation

## Table of Contents

- [Project Overview](#project-overview)
- [Directory Structure](#directory-structure)
- [Entry Points](#entry-points)
- [Architecture Layers](#architecture-layers)
- [Service Architecture](#service-architecture)
- [Control Flow](#control-flow)
- [Message Passing System](#message-passing-system)
- [Storage Layers](#storage-layers)
- [Build System](#build-system)

---

## Project Overview

- **Name**: `passbolt-browser-extension`
- **Version**: 5.13.4
- **License**: AGPL-3.0
- **Description**: Open-source password manager browser extension for teams
- **Node Requirement**: `>=22.14.0`

### Browser Targets

| Browser | Manifest Version | Background Mechanism |
|---------|------------------|---------------------|
| Firefox | MV2 | `background.page: "index.html"` |
| Chrome/Chromium | MV2 | `background.page: "index.html"` |
| Chrome/Chromium | MV3 | `background.service_worker: "serviceWorker.js"` |
| Safari | MV2 | `background.page: "index.html"` |

---

## Directory Structure

```
passbolt_browser_extension/
├── src/
│   ├── all/                          # Shared/cross-browser code (bulk of logic)
│   │   ├── background_page/          # Extension background process
│   │   │   ├── controller/           # 56 controller modules
│   │   │   ├── model/                # 34 model/domain modules
│   │   │   ├── event/                # 38 event handler modules
│   │   │   ├── service/              # 58 service modules
│   │   │   ├── pagemod/              # 18 pagemod definitions
│   │   │   ├── sdk/                  # Low-level SDK utilities (port, i18n, storage)
│   │   │   ├── utils/                # Shared utilities
│   │   │   ├── error/                # Error handling
│   │   │   ├── vendors/              # Vendored libraries
│   │   │   ├── index.js              # Background page entry point
│   │   │   └── index.html            # Background page HTML
│   │   ├── contentScripts/js/        # Content scripts injected into web pages
│   │   │   ├── app/                  # Entry points (App, Setup, Recover, Login, etc.)
│   │   │   ├── controller/           # Content-script-side controllers
│   │   │   ├── message/              # Message handlers
│   │   │   └── service/              # Content-script services
│   │   ├── webAccessibleResources/   # Extension UI (iframes, popup)
│   │   │   ├── js/app/               # WAR entry points
│   │   │   ├── js/lib/               # Shared libraries
│   │   │   └── *.html                # HTML shells
│   │   ├── locales/                  # i18n translations (17+ languages)
│   │   └── _locales/                 # Chrome extension locale format
│   ├── firefox/                      # Firefox-specific overrides
│   │   └── manifest.json             # Firefox MV2 manifest
│   ├── chrome/                       # Chrome MV2-specific overrides
│   │   ├── manifest.json             # Chrome MV2 manifest
│   │   └── polyfill/                 # Chrome polyfills
│   ├── chrome-mv3/                   # Chrome MV3-specific
│   │   ├── manifest.json             # Chrome MV3 manifest
│   │   ├── serviceWorker/            # MV3 service worker code
│   │   ├── offscreens/               # Offscreen document (clipboard, fetch)
│   │   ├── polyfill/                 # MV3 polyfills
│   │   └── index.js                  # MV3 service worker entry
│   └── safari/                       # Safari-specific overrides
│       ├── manifest.json             # Safari manifest
│       ├── background_page/          # Safari background overrides
│       └── common/                   # Safari compatibility
├── webpack/                          # Webpack build utilities
├── test/                             # Test infrastructure
├── scripts/                          # CI/CD and release scripts
├── doc/                              # Architecture diagrams
├── build-safari-extension/           # Safari Xcode project
└── .github/                          # GitHub workflows
```

---

## Entry Points

### Background Scripts

| File | Purpose |
|------|---------|
| `src/all/background_page/index.js` | Main background page entry (Firefox, Chrome MV2, Safari) |
| `src/all/background_page/index.html` | Background page HTML for MV2 browsers |
| `src/chrome-mv3/index.js` | Chrome MV3 service worker entry |
| `src/chrome-mv3/serviceWorker.js` | MV3 service worker bootstrap |
| `src/safari/background_page/index.js` | Safari-specific background page entry |

### Content Scripts (Programmatically Injected)

| File | Purpose |
|------|---------|
| `src/all/contentScripts/js/app/App.js` | Main app content script (Passbolt web app pages) |
| `src/all/contentScripts/js/app/Setup.js` | Setup/registration flow |
| `src/all/contentScripts/js/app/Recover.js` | Account recovery flow |
| `src/all/contentScripts/js/app/Login.js` | Authentication UI |
| `src/all/contentScripts/js/app/AccountRecovery.js` | Account recovery pages |
| `src/all/contentScripts/js/app/BrowserIntegration.js` | Third-party website autofill |
| `src/all/contentScripts/js/app/PublicWebsiteSignIn.js` | Public website sign-in |

### Web-Accessible Resources

| File | Purpose |
|------|---------|
| `src/all/webAccessibleResources/js/app/QuickAccess.js` | Toolbar popup (password search/autofill) |
| `src/all/webAccessibleResources/js/app/App.js` | Full app UI in iframe |
| `src/all/webAccessibleResources/js/app/Login.js` | Login iframe |
| `src/all/webAccessibleResources/js/app/Setup.js` | Setup iframe |
| `src/all/webAccessibleResources/js/app/Recover.js` | Recover iframe |
| `src/all/webAccessibleResources/js/app/AccountRecovery.js` | Account recovery iframe |
| `src/all/webAccessibleResources/js/app/InFormCallToAction.js` | Save/autofill prompts |
| `src/all/webAccessibleResources/js/app/InFormMenu.js` | Credential selection dropdown |
| `src/all/webAccessibleResources/js/app/Download.js` | File download handler |

### Chrome MV3 Offscreen Document

| File | Purpose |
|------|---------|
| `src/chrome-mv3/offscreens/offscreen.js` | Offscreen document script (clipboard, fetch) |
| `src/chrome-mv3/offscreens/offscreen.html` | Offscreen document HTML |

---

## Architecture Layers

The extension follows a **multi-process architecture** with four distinct layers:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Background Page / Service Worker              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │ Controllers  │  │  Services   │  │   Models    │             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
│         ↑                 ↑                 ↑                   │
│         └─────────────────┴─────────────────┘                   │
│                           │                                     │
│                    ┌──────┴──────┐                              │
│                    │   Port SDK  │                              │
│                    └──────┬──────┘                              │
└───────────────────────────┼─────────────────────────────────────┘
                            │ Port-based RPC
┌───────────────────────────┼─────────────────────────────────────┐
│                           │         Content Scripts             │
│  ┌────────────────────────┴────────────────────────────────┐   │
│  │              Message Port Connection                     │   │
│  └────────────────────────┬────────────────────────────────┘   │
│                           │                                     │
│  ┌────────────────────────┴────────────────────────────────┐   │
│  │              React UI Components                         │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────┼─────────────────────────────────────┐
│                           │      Web-Accessible Resources       │
│  ┌────────────────────────┴────────────────────────────────┐   │
│  │              Extension UI (iframes/popups)               │   │
│  │  - QuickAccess Popup                                     │   │
│  │  - App iframe                                            │   │
│  │  - Login/Setup/Recover iframes                           │   │
│  │  - In-Form CTA/Menu                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Location | Role |
|-------|----------|------|
| **Background Page/Service Worker** | `src/all/background_page/` | Central hub: port management, API calls, encryption, state |
| **Content Scripts** | `src/all/contentScripts/js/` | Injected into web pages; bridges page DOM and background |
| **Web Accessible Resources** | `src/all/webAccessibleResources/js/` | Extension UI running in extension iframes/popups |
| **Pagemods** | `src/all/background_page/pagemod/` | URL-matching rules for content script injection |

---

## Service Architecture

Services are organized under `src/all/background_page/service/` with platform-specific services under `src/chrome-mv3/`, `src/safari/`, and `src/chrome/`.

### Service Layering Pattern

```
┌─────────────────────────────────────┐
│         Domain Services             │  Business logic, orchestration
│  (FindResourcesService, etc.)       │
├─────────────────────────────────────┤
│         API Services                │  Low-level HTTP clients
│  (ResourceService, FolderService)   │
├─────────────────────────────────────┤
│         Abstract Service            │  Base class with common utilities
│  (AbstractService)                  │
└─────────────────────────────────────┘
```

### Account & Authentication Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **GetActiveAccountService** | `service/account/getActiveAccountService.js` | Retrieves active user account from storage |
| **BuildApiClientOptionsService** | `service/account/buildApiClientOptionsService.js` | Builds API client configuration from account |
| **GetDecryptedUserPrivateKeyService** | `service/account/getDecryptedUserPrivateKeyService.js` | Decrypts user's private GPG key |
| **AuthenticationStatusService** | `service/authenticationStatusService.js` | Checks authentication status via API |
| **CheckAuthStatusService** | `service/auth/checkAuthStatusService.js` | Cached authentication status checking |
| **AuthVerifyLoginChallengeService** | `service/auth/authVerifyLoginChallengeService.js` | Verifies SRP/GPG login challenge |
| **AuthVerifyServerChallengeService** | `service/auth/authVerifyServerChallengeService.js` | Verifies server identity challenge |
| **DecryptUserAuthTokenService** | `service/auth/decryptUserAuthTokenService.js` | Decrypts user authentication token |
| **PostLoginService** | `service/auth/postLoginService.js` | Orchestrates post-login actions |
| **PostLogoutService** | `service/auth/postLogoutService.js` | Orchestrates post-logout cleanup |
| **StartLoopAuthSessionCheckService** | `service/auth/startLoopAuthSessionCheckService.js` | Periodic session validity checking |

### Crypto Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **EncryptMessageService** | `service/crypto/encryptMessageService.js` | Encrypts messages using OpenPGP |
| **DecryptMessageService** | `service/crypto/decryptMessageService.js` | Decrypts OpenPGP encrypted messages |
| **DecryptSecretsService** | `service/crypto/decryptSecretsService.js` | Batch-decrypts multiple secret entities |
| **DecryptPrivateKeyService** | `service/crypto/decryptPrivateKeyService.js` | Decrypts passphrase-protected private key |
| **EncryptPrivateKeyService** | `service/crypto/encryptPrivateKeyService.js` | Encrypts private key with passphrase |
| **GenerateGpgKeyPairService** | `service/crypto/generateGpgKeyPairService.js` | Generates new OpenPGP key pair |
| **SignMessageService** | `service/crypto/signMessageService.js` | Signs messages using private key |
| **VerifyGpgKeyService** | `service/crypto/verifyGpgKeyService.js` | Validates GPG key integrity |
| **SignGpgKeyService** | `service/crypto/signGpgKeyService.js` | Signs another user's GPG key (web-of-trust) |
| **CheckPassphraseService** | `service/crypto/checkPassphraseService.js` | Validates passphrase against private key |
| **GenerateSsoKeyService** | `service/crypto/generateSsoKeyService.js` | Generates AES keys for SSO |
| **EncryptSsoPassphraseService** | `service/crypto/encryptSsoPassphraseService.js` | Encrypts passphrase using SSO-derived keys |
| **DecryptSsoPassphraseService** | `service/crypto/decryptSsoPassphraseService.js` | Decrypts passphrase from SSO-encrypted data |

### Resource (Password) Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **FindResourcesService** | `service/resource/findResourcesService.js` | Finds resources from API with filters |
| **GetOrFindResourcesService** | `service/resource/getOrFindResourcesService.js` | Cache-first resource retrieval |
| **FindAndUpdateResourcesLocalStorageService** | `service/resource/findAndUpdateResourcesLocalStorageService.js` | Syncs local storage with API |
| **ResourceCreateService** | `service/resource/create/resourceCreateService.js` | Creates new resources with encryption |
| **MoveResourcesService** | `service/move/moveResourcesService.js` | Moves resources between folders |

### Sharing & Permission Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **ShareResourceService** | `service/share/shareResourceService.js` | Full sharing workflow with encryption |
| **ShareFoldersService** | `service/share/shareFoldersService.js` | Shares entire folders with cascading permissions |
| **SearchUsersAndGroupsService** | `service/share/searchUsersAndGroupsService.js` | Searches for users/groups to share with |
| **FindPermissionsService** | `service/permission/findPermissionsService.js` | Retrieves permission entries |

### Group Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **CreateGroupService** | `service/group/createGroupService.js` | Creates groups via API |
| **GroupUpdateService** | `service/group/groupUpdateService.js` | Updates group membership |
| **GroupUpdateSecretsCryptoService** | `service/group/groupUpdateSecretsCryptoService.js` | Re-encrypts secrets on membership change |
| **FindGroupsService** | `service/group/findGroupsService.js` | Finds groups from API |
| **GetOrFindGroupsService** | `service/group/getOrFindGroupsService.js` | Cache-first group retrieval |

### Folder Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **FindFoldersService** | `service/folder/findFoldersService.js` | Finds folders from API |
| **GetOrFindFoldersService** | `service/folder/getOrFindFoldersService.js` | Cache-first folder retrieval |
| **FindAndUpdateFoldersLocalStorageService** | `service/folder/findAndUpdateFoldersLocalStorageService.js` | Syncs folders in local storage |

### Metadata Services (V5 Resource Type)

| Service | File Path | Description |
|---------|-----------|-------------|
| **DecryptMetadataService** | `service/metadata/decryptMetadataService.js` | Decrypts resource metadata (V5) |
| **EncryptMetadataService** | `service/metadata/encryptMetadataService.js` | Encrypts resource metadata (V5) |
| **CreateMetadataKeyService** | `service/metadata/createMetadataKeyService.js` | Creates metadata encryption keys |
| **FindMetadataKeysService** | `service/metadata/findMetadataKeysService.js` | Finds metadata keys from API |
| **TrustMetadataKeyService** | `service/metadata/trustMetadataKeyService.js` | Marks metadata key as trusted |
| **RotateMetadataKeyService** | `service/metadata/rotateMetadata/` | Metadata key rotation workflows |

### Session & Passphrase Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **GetPassphraseService** | `service/passphrase/getPassphraseService.js` | Retrieves or requests user's master passphrase |
| **PassphraseStorageService** | `service/session_storage/passphraseStorageService.js` | Stores passphrase in session storage |
| **KeepSessionAliveService** | `service/session_storage/keepSessionAliveService.js` | Periodically pings API to keep session alive |
| **SaveSessionKeysService** | `service/sessionKey/saveSessionKeysService.js` | Encrypts and saves session key bundles |
| **GetOrFindSessionKeysService** | `service/sessionKey/getOrFindSessionKeysService.js` | Cache-first session keys retrieval |

### SSO (Single Sign-On) Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **GenerateSsoKitService** | `service/sso/generateSsoKitService.js` | Generates SSO kits with crypto keys |
| **PopupHandlerService** | `service/sso/popupHandlerService.js` | Manages SSO provider popup windows |
| **QualifySsoLoginErrorService** | `service/sso/qualifySsoLoginErrorService.js` | Classifies SSO login errors |

### UI & Browser Integration Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **ToolbarService** | `service/toolbar/toolbarService.js` | Manages toolbar: shortcuts, badges, icon states |
| **BrowserExtensionIconService** | `service/ui/browserExtensionIcon.service.js` | Controls extension icon state |
| **BrowserTabService** | `service/ui/browserTab.service.js` | Wrapper for browser tab APIs |
| **QuickAccessService** | `service/ui/quickAccess.service.js` | Manages Quick Access popup |
| **ProgressService** | `service/progress/progressService.js` | Progress bar UI for long operations |
| **WebNavigationService** | `service/webNavigation/webNavigationService.js` | Handles navigation events for injection |

### Worker & Message Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **WorkerService** | `service/worker/workerService.js` | Manages content script workers |
| **MessageService** | `contentScripts/js/service/messageService.js` | Content script message handler |

### Clipboard Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **CopyToClipboardService** | `service/clipboard/copyToClipboardService.js` | Copies data with auto-flush after 30s |
| **ClipboardProviderService** | `service/clipboard/clipboardProviderService.js` | Platform-specific clipboard implementation |
| **RequestClipboardOffscreenService** | `chrome-mv3/serviceWorker/service/clipboard/` | MV3 clipboard delegation to offscreen |

### Infrastructure Services

| Service | File Path | Description |
|---------|-----------|-------------|
| **AbstractService** | `service/api/abstract/abstractService.js` | Base class for all API services |
| **ExecuteConcurrentlyService** | `service/execute/executeConcurrentlyService.js` | Controlled concurrency with web locks |
| **GlobalAlarmService** | `service/alarm/globalAlarmService.js` | Browser alarms for periodic tasks |
| **SystemRequirementService** | `service/systemRequirementService/` | Browser/system requirements check |

### API Services (Low-Level HTTP Clients)

Located under `src/all/background_page/service/api/`:

| Service | Directory | Description |
|---------|-----------|-------------|
| **ResourceService** | `api/resource/` | Resources CRUD API |
| **FolderService** | `api/folder/` | Folders CRUD API |
| **GroupApiService** | `api/group/` | Groups CRUD API |
| **ShareApiService** | `api/share/` | Sharing API |
| **AuthLoginService** | `api/auth/` | Login API |
| **CommentApiService** | `api/comment/` | Comments CRUD API |
| **PermissionService** | `api/permission/` | Permissions CRUD API |
| **SecretService** | `api/secret/` | Secrets CRUD API |
| **TagApiService** | `api/tag/` | Tags CRUD API |
| **SessionKeysBundlesApiService** | `api/sessionKey/` | Session key bundles API |
| **SubscriptionApiService** | `api/subscription/` | Subscription API |
| **PasswordPoliciesService** | `api/passwordPolicies/` | Password policies API |
| **PasswordExpirySettingsService** | `api/passwordExpiry/` | Password expiry settings API |

---

## Control Flow

### Browser Event Listeners (Background Entry Point)

**File:** `src/all/background_page/index.js`

```javascript
browser.runtime.onInstalled       -> OnExtensionInstalledController.exec
browser.runtime.onUpdateAvailable -> OnExtensionUpdateAvailableService.exec
browser.runtime.onStartup         -> OnStartUpService.exec
browser.runtime.onConnect         -> PortManager.onPortConnect
browser.tabs.onUpdated            -> TabService.exec
browser.tabs.onActivated          -> ToolbarService.handleSuggestedResourcesOnActivatedTab
browser.tabs.onRemoved            -> PortManager.onTabRemoved
browser.alarms.onAlarm            -> GlobalAlarmService.exec
browser.windows.onFocusChanged    -> ToolbarService.handleSuggestedResourcesOnFocusedWindow
browser.commands.onCommand        -> ToolbarService.handleShortcutPressed
```

### Pagemod System

**File:** `src/all/background_page/pagemod/pagemodManager.js`

Maintains an ordered list of 14 pagemods. On each navigation, iterates through them to find the first whose `canBeAttachedTo(frameDetails)` returns true, then calls `injectFiles()`.

#### Registered Pagemods (Priority Order)

| Pagemod | App Name | URL Match |
|---------|----------|-----------|
| RecoverBootstrapPagemod | "RecoverBootstrap" | /recover URL |
| SetupBootstrapPagemod | "SetupBootstrap" | /setup URL |
| AuthBootstrapPagemod | "AuthBootstrap" | /login URL |
| **AppBootstrapPagemod** | "AppBootstrap" | App URL (authenticated) |
| AccountRecoveryBootstrapPagemod | "AccountRecoveryBootstrap" | /account-recovery URL |
| PublicWebsiteSignInPagemod | "PublicWebsiteSignIn" | passbolt.com sign-in |
| **WebIntegrationPagemod** | "WebIntegration" | Any non-passbolt HTTP(S) page |
| QuickAccessPagemod | "QuickAccess" | quickaccess popup |
| InFormCallToActionPagemod | "InFormCallToAction" | Injected into forms |
| InFormMenuPagemod | "InFormMenu" | Injected into forms |

#### Bootstrap → Full App Pattern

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

### Event System

Each event module exports a `listen(worker, apiClientOptions, account)` function that registers named event handlers on the worker's port.

**File:** `src/all/background_page/event/` (38 event files)

#### Event Namespaces

| Namespace | Example Events |
|-----------|---------------|
| `passbolt.auth.*` | `login`, `logout`, `verify-server-key`, `verify-passphrase`, `check-status` |
| `passbolt.resources.*` | `create`, `update`, `delete-all`, `find-details`, `move-by-ids` |
| `passbolt.folders.*` | `create`, `update`, `delete`, `find-details`, `move-by-id` |
| `passbolt.share.*` | `resources.save`, `folders.save`, `search-aros` |
| `passbolt.users.*` | `get-all`, `create`, `update`, `delete`, `find-logged-in-user` |
| `passbolt.groups.*` | Group CRUD and membership |
| `passbolt.secret.*` | `find-by-resource-id` |
| `passbolt.keyring.*` | Key management |
| `passbolt.config.*` | `read`, `readAll` |
| `passbolt.addon.*` | `is-configured`, `check-domain`, `get-domain`, `get-version` |
| `passbolt.port.*` | `generate-id`, `disconnect`, `check`, `ready`, `connect` |
| `passbolt.sso.*` | `sign-in`, `get-local-configured-provider`, `delete-local-kit` |
| `passbolt.metadata.*` | Key management, migration, types settings |
| `passbolt.clipboard.*` | `copy`, `copy-temporarily`, `cancel-content-flush` |
| `passbolt.progress.*` | `open-progress-dialog`, `update`, `close-progress-dialog` |
| `passbolt.web-integration.*` | `autosave`, `fill-credentials` |
| `passbolt.quickaccess.*` | `use-resource-on-current-tab`, `prepare-resource` |
| `passbolt.tags.*` | `find-all`, `update`, `delete`, `add-resources-tag` |
| `passbolt.tabs.*` | `reload`, `open-admin-page`, `open-trusted-domain` |
| `passbolt.account-recovery.*` | Organization policy CRUD, user requests |
| `passbolt.password-policies.*` | `get`, `save` |
| `passbolt.subscription.*` | `get`, `create`, `update`, `downgrade` |

### Controller Pattern

```javascript
class ResourceCreateController {
  constructor(worker, requestId, apiClientOptions, account) {
    this.worker = worker;
    this.requestId = requestId;
    this.apiClientOptions = apiClientOptions;
    this.account = account;
  }

  async _exec(resourceDto, plaintextDto) {
    try {
      const result = await this.exec(resourceDto, plaintextDto);
      this.worker.port.emit(this.requestId, "SUCCESS", result);
    } catch (error) {
      this.worker.port.emit(this.requestId, "ERROR", error);
    }
  }

  async exec(resourceDto, plaintextDto) {
    // Business logic here
  }
}
```

---

## Message Passing System

### Port-Based RPC Architecture

The primary communication channel uses Chrome's `runtime.connect()` port API wrapped in a custom event-emitter pattern.

#### Port Wrapper (Background Side)

**File:** `src/all/background_page/sdk/port.js`

The `Port` class provides:
- `on(name, callback)` / `once(name, callback)` — listen for named messages
- `emit(...args)` — send a named message (fire-and-forget)
- `request(message, ...args)` — send message and return Promise (UUID-based correlation)

Message format: JSON arrays `["eventName", requestId?, ...args]`

#### Port Wrapper (Content Script / UI Side)

**File:** `src/all/webAccessibleResources/js/lib/port.js`

Mirror of background `Port` with same API. Key addition: `connectIfDisconnected()` with lock for MV3 service worker sleep/wake cycles.

#### PortManager (Central Port Registry)

**File:** `src/all/background_page/sdk/port/portManager.js`

Singleton that:
1. Receives `browser.runtime.onConnect` events
2. Validates port sender (tab ID, frame ID)
3. Wraps raw port in `Port` instance
4. Delegates to `PagemodManager.attachEventToPort(port, appName)`
5. Emits `passbolt.port.ready` to signal content script

#### Request/Response Protocol

```
Content Script/UI                          Background Page
       |                                         |
       |-- port.request("passbolt.X.Y", args) -->|
       |   (generates UUID requestId)            |
       |                                         |-- Controller._exec(args)
       |                                         |-- port.emit(requestId, "SUCCESS", result)
       |<-- Promise resolves with result ---------|
       |                                         |
       |   OR on error:                          |
       |                                         |-- port.emit(requestId, "ERROR", error)
       |<-- Promise rejects with error -----------|
```

### Secondary Message Channel

**File:** `src/all/contentScripts/js/service/messageService.js`

Uses `browser.runtime.onMessage` for one-shot messages (port reconnection):

```
Background -> Content Script: "passbolt.port.connect" with workerId
```

---

## Cross-Component Communication Flows

### Autofill Flow

```
1. User clicks resource in QuickAccess popup
2. QuickAccess emits passbolt.quickaccess.use-resource-on-current-tab
3. Background AutofillController gets WebIntegration worker for target tab
4. Background decrypts secret using user's passphrase
5. Background emits passbolt.web-integration.fill-credentials to WebIntegration
6. WebIntegration script fills login form
```

### Auth Session Check Loop

```
1. After login, PostLoginService.exec() starts StartLoopAuthSessionCheckService
2. Creates 1-minute recurring alarm "AuthSessionCheck"
3. On each alarm, CheckAuthStatusService queries API
4. If not authenticated, PostLogoutService.exec() fires:
   - Emits passbolt.auth.after-logout to App and InFormCallToAction workers
   - Flushes local storage and clipboard
   - Clears alarm
   - Deactivates toolbar icon
```

### Passphrase Request Flow

```
1. Controller needs passphrase → GetPassphraseService.getPassphrase(worker)
2. Checks PassphraseStorageService (session storage) first
3. If not stored, calls worker.port.request("passbolt.passphrase.request") back to UI
4. UI shows passphrase dialog, user enters passphrase
5. UI responds with {passphrase, rememberMe} on requestId
6. Background validates passphrase by decrypting user's private key
7. If rememberMe, stores in session storage with timeout alarm
```

### Port Reconnection (MV3 Service Worker Wake-Up)

```
1. MV3 service worker goes to sleep; all ports disconnect
2. User navigates; TabService.exec fires
3. TabService.handleNavigation finds worker in session storage but no port
4. Sets worker status to "reconnecting"
5. Sends browser.tabs.sendMessage("passbolt.port.connect", workerId)
6. Content script's MessageService receives it, ConnectPortController calls port.connectIfDisconnected()
7. New port connection fires PortManager.onPortConnect; worker restored to "connected"
```

### Alarm-Based Services

**File:** `src/all/background_page/service/alarm/globalAlarmService.js`

| Alarm Name | Service | Purpose |
|------------|---------|---------|
| `AuthSessionCheck` | `StartLoopAuthSessionCheckService` | Checks auth status every 60s |
| `PassphraseStorageFlush` | `PassphraseStorageService` | Flushes stored passphrase after timeout |
| `SessionKeepAlive` | `KeepSessionAliveService` | Pings API every 15min to keep session alive |
| `ClipboardTemporaryContentFlush` | `CopyToClipboardService` | Clears clipboard 30s after temporary copy |

---

## Storage Layers

| Storage | API | Purpose |
|---------|-----|---------|
| `browser.storage.session` | `WorkersSessionStorage`, `PassphraseStorageService`, `AuthStatusLocalStorage` | Ephemeral worker registry, passphrase cache, auth status |
| `browser.storage.local` | `Config`, `User` model | Persistent user config, trusted domain |
| IndexedDB | Various models | Local cache of API resources, users, groups, folders |
| `browser.alarms` | Multiple services | Timers for session check, passphrase flush, clipboard flush |

### Local Storage Sync Pattern

Most domain services follow this caching pattern:

```
Find*Service → GetOrFind*Service → FindAndUpdate*LocalStorageService
```

- `Find*Service` — Direct API call
- `GetOrFind*Service` — Cache-first, falls back to API
- `FindAndUpdate*LocalStorageService` — Syncs local storage with API

---

## Build System

### Webpack Configuration

| File | Purpose |
|------|---------|
| `webpack.config.js` | Top-level config; chains all 4 browser builds |
| `webpack.common.config.js` | Shared entry points (content scripts, WAR scripts) |
| `webpack.mv2.config.js` | MV2-specific config (background page) |
| `webpack.mv3.config.js` | MV3-specific config (service worker, offscreen) |
| `webpack.safari-background-page.config.js` | Safari background page config |
| `webpack.firefox.config.js` | Firefox build orchestrator |
| `webpack.chromium-mv2.config.js` | Chromium MV2 build orchestrator |
| `webpack.chromium-mv3.config.js` | Chromium MV3 build orchestrator |
| `webpack.safari.config.js` | Safari build orchestrator |

### Build Commands

```bash
npm run build              # Build all browsers
npm run build:firefox      # Build Firefox only
npm run build:chromium     # Build Chromium MV2 only
npm run build:chromium-mv3 # Build Chromium MV3 only
npm run build:safari       # Build Safari only
```

### Testing

```bash
npm test                   # Run all tests
npm run test:watch         # Run tests in watch mode
npm run test:coverage      # Run tests with coverage
```

### Code Quality

```bash
npm run lint               # Run ESLint
npm run lint:fix           # Fix ESLint issues
```

---

## Key Patterns Summary

1. **Port-based RPC**: All background ↔ UI/content communication uses named ports with JSON-serialized array messages and UUID-based request/response correlation.

2. **Event Module Pattern**: Each domain (resources, auth, folders, etc.) has an event file that maps named messages to controller classes.

3. **Controller Pattern**: `_exec()` wraps `exec()` with try/catch and emits SUCCESS/ERROR on the requestId.

4. **Pagemod Matching**: URL-based content script injection with priority ordering and authentication checks.

5. **Bootstrap → Full App**: Two-phase pagemod attachment where a lightweight bootstrap establishes the port, then a full application pagemod attaches all event handlers.

6. **Worker Session Storage**: All injected content script instances are tracked as workers in session storage for lifecycle management.

7. **Alarm-Driven Background Tasks**: Periodic checks use `browser.alarms` with a top-level dispatcher for MV3 compatibility.

8. **Dual Message Channels**: Ports (`runtime.connect`) for persistent bidirectional communication; `runtime.onMessage` for one-shot port reconnection messages.

9. **Local Storage Sync**: Cache-first pattern with API fallback for resources, folders, groups, and users.

10. **MV3 Offscreen Pattern**: Service worker delegates clipboard and fetch operations to offscreen document.
