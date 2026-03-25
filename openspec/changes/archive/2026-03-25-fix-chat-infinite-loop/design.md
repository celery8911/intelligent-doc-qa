## Context

The `useChat` hook in `apps/web/src/hooks/useChat.ts` uses `@ai-sdk/react`'s `useAiChat` hook for streaming chat functionality. The hook creates `onFinish` and `onError` callbacks using `useCallback`, but the dependency arrays are incomplete, causing these callbacks to be recreated on every render. This triggers `useAiChat` to re-initialize, which causes an infinite re-render loop that manifests as "Maximum update depth exceeded" after two consecutive conversations.

Current problematic code:
- `onFinish` depends on `refetchHistory` and `refetchSessions` but these are not memoized
- `onError` has an empty dependency array but should be stable
- When callbacks recreate, `useAiChat` reinitializes, triggering more renders

## Goals / Non-Goals

**Goals:**
- Fix the infinite loop by ensuring callbacks have stable references
- Maintain all existing functionality of the chat hook
- Ensure callbacks update only when their actual dependencies change
- Allow unlimited consecutive conversations without crashes

**Non-Goals:**
- Refactoring the overall architecture of the chat system
- Changing the API or interface of the `useChat` hook
- Modifying the streaming behavior or message handling logic
- Performance optimization beyond fixing the infinite loop

## Decisions

### Decision 1: Memoize query refetch functions
**Choice:** Wrap `refetchHistory` and `refetchSessions` in `useCallback` or extract stable references from the query objects.

**Rationale:** The `useQuery` hook from `@tanstack/react-query` returns a new `refetch` function reference on every render by default. By memoizing these or using stable references, we prevent `onFinish` from being recreated unnecessarily.

**Alternatives considered:**
- Use `queryClient.invalidateQueries()` instead of `refetch()`: More complex and changes the data fetching pattern
- Move callbacks outside the component: Would lose access to component state and props

### Decision 2: Verify onError dependencies
**Choice:** Keep `onError` with an empty dependency array since it only uses stable functions.

**Rationale:** `toast.error`, `setPendingQuestion`, and `setLastStreamedText` are all stable references (toast is a singleton, setState functions are stable from `useState`). No external dependencies need to be tracked.

**Alternatives considered:**
- Add all used functions to dependency array: Unnecessary and could cause unwanted recreations

### Decision 3: Fix dependency arrays rather than restructure
**Choice:** Fix the `useCallback` dependency arrays without major refactoring.

**Rationale:** The current architecture is sound; the issue is purely a dependency tracking problem. Minimal changes reduce risk and maintain existing behavior.

**Alternatives considered:**
- Refactor to use a reducer pattern: Overkill for this specific issue
- Extract callbacks to separate hooks: Adds complexity without clear benefit

## Risks / Trade-offs

**Risk:** Stale closures if dependencies are missed
→ **Mitigation:** Carefully audit all variables used within callbacks and ensure they're either stable or included in dependency arrays. Add comments documenting why certain dependencies are omitted.

**Risk:** Breaking existing behavior if refetch functions behave differently when memoized
→ **Mitigation:** Test thoroughly with multiple consecutive conversations. The refetch functions should behave identically whether memoized or not.

**Trade-off:** Slightly more complex code with additional `useCallback` wrappers
→ **Benefit:** Prevents infinite loops and enables stable chat functionality. The complexity is minimal and well-documented.
