## Why

When users create a new session in the QA interface, the previously selected documents remain selected and are carried over to the new session. This creates confusion as users expect a fresh start with "All documents" scope when beginning a new conversation. The document selection should be reset to the default state (all documents) when creating a new session.

## What Changes

- Clear document selection (reset to "All documents") when user creates a new session
- Ensure new sessions start with a clean slate for document scope
- Maintain existing document selection behavior when switching between existing sessions

## Capabilities

### New Capabilities
- `session-doc-scope-reset`: Automatically reset document selection to default when creating a new session

### Modified Capabilities
<!-- No existing capabilities are being modified at the requirements level -->

## Impact

- `apps/web/src/app/qa/page.tsx`: Add logic to reset `selectedDocIds` when creating new session
- `apps/web/src/hooks/useSessions.ts`: May need to expose a callback for post-creation actions
- User experience: Users will see "All documents" scope when starting a new session
- No breaking changes to existing functionality
