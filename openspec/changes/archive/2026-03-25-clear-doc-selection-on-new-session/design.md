## Context

Currently in `apps/web/src/app/qa/page.tsx`, the `selectedDocIds` state is managed at the page component level. When a user creates a new session via the `createSession` function from `useSessions` hook, the `selectedDocIds` state is not reset, causing the document selection to persist into the new session. This creates a confusing user experience where users expect a fresh start with "All documents" scope.

The `useSessions` hook in `apps/web/src/hooks/useSessions.ts` handles session creation through a mutation that calls `setSessionId` on success, but has no mechanism to trigger side effects like clearing document selection.

## Goals / Non-Goals

**Goals:**
- Reset `selectedDocIds` to empty array (representing "All documents") when creating a new session
- Maintain document selection when switching between existing sessions
- Preserve URL-based document selection until new session is created
- Keep the implementation simple and localized to the QA page component

**Non-Goals:**
- Persisting document selection per session in the database
- Changing how document selection works for existing sessions
- Modifying the `useSessions` hook API significantly
- Adding complex state management libraries

## Decisions

### Decision 1: Reset document selection in QA page component
**Choice:** Add a callback to `createSession` that resets `selectedDocIds` after successful session creation.

**Rationale:** The document selection state lives in the QA page component, so it makes sense to handle the reset there. This keeps the logic close to where the state is defined and avoids coupling the `useSessions` hook to document selection concerns.

**Alternatives considered:**
- Store document selection per session in database: Too complex for this use case, adds unnecessary persistence
- Move document selection state into `useSessions` hook: Creates tight coupling between session management and document selection
- Use React Context for document selection: Overkill for a single-page concern

### Decision 2: Modify createSession to accept optional callback
**Choice:** Update `useSessions` to allow passing an `onSessionCreated` callback that runs after successful session creation.

**Rationale:** This provides a clean extension point for post-creation actions without modifying the core session creation logic. The callback pattern is familiar and flexible.

**Alternatives considered:**
- Return a promise from createSession: Would require changing the mutation pattern
- Use a separate effect to watch sessionId changes: Difficult to distinguish between "new session created" vs "switched to existing session"
- Expose the mutation directly: Breaks encapsulation of the hook

### Decision 3: Clear selection immediately after mutation success
**Choice:** Reset `selectedDocIds` in the `onSessionCreated` callback, which runs after `setSessionId` but before `refetchSessions`.

**Rationale:** This ensures the UI updates in the correct order: session switches first, then document selection clears, then session list refreshes. Users see a smooth transition.

**Alternatives considered:**
- Clear before session creation: Would briefly show "All documents" in the old session
- Clear in a useEffect watching sessionId: Race conditions and difficulty distinguishing new vs existing sessions

## Risks / Trade-offs

**Risk:** If `createSession` fails, document selection might be cleared prematurely
→ **Mitigation:** Only clear selection in the success callback, not before mutation starts

**Risk:** URL-based document selection might be cleared unexpectedly
→ **Mitigation:** The URL parameter is only read once on mount via useEffect, so clearing `selectedDocIds` won't affect it unless user creates a new session

**Trade-off:** Adding a callback parameter to `createSession` increases API surface
→ **Benefit:** Provides flexibility for future post-creation actions without modifying the hook again
