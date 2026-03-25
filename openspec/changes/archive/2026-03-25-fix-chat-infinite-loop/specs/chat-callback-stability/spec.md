## ADDED Requirements

### Requirement: Chat callbacks maintain stable references
The `useChat` hook SHALL ensure that callback functions passed to `useAiChat` maintain stable references across renders to prevent infinite re-render loops.

#### Scenario: Callbacks do not recreate on every render
- **WHEN** the component using `useChat` re-renders
- **THEN** the `onFinish` and `onError` callbacks SHALL maintain the same reference
- **THEN** the hook SHALL NOT trigger re-initialization of `useAiChat`

#### Scenario: Callbacks update when dependencies change
- **WHEN** actual dependencies of callbacks change (e.g., `refetchHistory` or `refetchSessions` functions)
- **THEN** the callbacks SHALL update with new references
- **THEN** the new callbacks SHALL be used in subsequent chat operations

### Requirement: Dependency arrays are correctly specified
All `useCallback` hooks in `useChat` SHALL have complete and accurate dependency arrays to prevent stale closures and unnecessary recreations.

#### Scenario: onFinish callback has stable dependencies
- **WHEN** `onFinish` callback is created
- **THEN** it SHALL only depend on stable references from `refetchHistory` and `refetchSessions`
- **THEN** it SHALL NOT recreate on every render

#### Scenario: onError callback has no external dependencies
- **WHEN** `onError` callback is created
- **THEN** it SHALL have an empty dependency array since it only uses stable functions (`toast.error`, `setPendingQuestion`, `setLastStreamedText`)
- **THEN** it SHALL maintain the same reference across all renders

### Requirement: Multiple consecutive conversations work without errors
Users SHALL be able to send multiple consecutive messages in a chat session without encountering "Maximum update depth exceeded" errors.

#### Scenario: Two consecutive messages succeed
- **WHEN** user sends a first message and receives a response
- **THEN** the chat interface SHALL remain stable
- **WHEN** user sends a second message immediately after
- **THEN** the message SHALL be processed successfully without infinite loop errors

#### Scenario: Many consecutive messages succeed
- **WHEN** user sends multiple messages (more than 5) in succession
- **THEN** each message SHALL be processed successfully
- **THEN** no "Maximum update depth exceeded" error SHALL occur
