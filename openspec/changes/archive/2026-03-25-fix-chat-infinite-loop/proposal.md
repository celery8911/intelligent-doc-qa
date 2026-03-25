## Why

After two consecutive conversations in the chat interface, the application crashes with "Maximum update depth exceeded" error. This is caused by an infinite re-render loop in the `useChat` hook where `refetchHistory` and `refetchSessions` functions are recreated on every render, triggering the `onFinish` callback to be recreated, which causes `useAiChat` to re-initialize, leading to an infinite loop.

## What Changes

- Fix dependency arrays in `useCallback` hooks to prevent function recreation on every render
- Ensure `onFinish` and `onError` callbacks have stable references
- Prevent infinite loop in the chat streaming lifecycle

## Capabilities

### New Capabilities
- `chat-callback-stability`: Ensure chat hook callbacks maintain stable references across renders to prevent infinite re-render loops

### Modified Capabilities
<!-- No existing capabilities are being modified at the requirements level -->

## Impact

- `apps/web/src/hooks/useChat.ts`: Fix `useCallback` dependency arrays
- Users will be able to have multiple consecutive conversations without crashes
- No breaking changes to the API or component interfaces
