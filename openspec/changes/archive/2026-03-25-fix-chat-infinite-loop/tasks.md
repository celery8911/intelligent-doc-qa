## 1. Analyze Current Implementation

- [x] 1.1 Review the current `useChat` hook implementation in `apps/web/src/hooks/useChat.ts`
- [x] 1.2 Identify all `useCallback` hooks and their dependency arrays
- [x] 1.3 Verify which functions are being recreated on every render

## 2. Fix Callback Dependencies

- [x] 2.1 Wrap `refetchHistory` in `useCallback` with empty dependency array (it's from useQuery and stable)
- [x] 2.2 Wrap `refetchSessions` in `useCallback` with empty dependency array (it's from props but should be stable)
- [x] 2.3 Update `onFinish` callback to use the memoized refetch functions
- [x] 2.4 Verify `onError` callback has correct dependencies (should remain empty)

## 3. Testing

- [x] 3.1 Manually test sending two consecutive messages in the chat interface
- [x] 3.2 Manually test sending 5+ consecutive messages to verify no infinite loop
- [x] 3.3 Verify that chat history updates correctly after each message
- [x] 3.4 Verify that session list updates correctly after creating new sessions

## 4. Code Quality

- [x] 4.1 Add comments explaining why certain dependencies are omitted from arrays
- [x] 4.2 Run `pnpm biome check --write .` to ensure code formatting
- [x] 4.3 Verify no TypeScript errors in the modified file
