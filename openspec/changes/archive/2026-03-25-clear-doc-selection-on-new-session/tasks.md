## 1. Update useSessions Hook

- [x] 1.1 Modify `useSessions` hook to accept optional `onSessionCreated` callback parameter
- [x] 1.2 Call `onSessionCreated` callback in `createSessionMutation.onSuccess` after `setSessionId`
- [x] 1.3 Update `createSession` return function to pass through any provided callback

## 2. Update QA Page Component

- [x] 2.1 Pass `onSessionCreated` callback to `useSessions` hook that resets `selectedDocIds` to empty array
- [x] 2.2 Verify that document selection resets when creating new session
- [x] 2.3 Verify that document selection persists when switching between existing sessions

## 3. Testing

- [x] 3.1 Manually test: select specific documents, create new session, verify "All documents" is shown
- [x] 3.2 Manually test: select documents, switch to existing session, verify selection persists
- [x] 3.3 Manually test: navigate with URL documentId parameter, create new session, verify selection clears
- [x] 3.4 Manually test: create new session, verify queries search all documents

## 4. Code Quality

- [x] 4.1 Run `pnpm biome check --write .` to ensure code formatting
- [x] 4.2 Verify no TypeScript errors in modified files
