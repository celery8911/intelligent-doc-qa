# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - 底部按钮下拉列表超出视口
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to the concrete failing case: `buttonRect.bottom = 850`, `viewportHeight = 900`, `listHeight = 200`
  - Mock `getBoundingClientRect` to return `{ bottom: 850, left: 100, top: 820, ... }` and `window.innerHeight = 900`
  - Render `QAPage` (or the doc picker section), click the `folder_open` button
  - Assert that the rendered dropdown list's `top` style value is **less than** `window.innerHeight` (i.e., list starts within viewport)
  - Assert that `top + listHeight <= window.innerHeight` (list is fully visible)
  - Run test on UNFIXED code (`openPicker` sets `top = rect.bottom + 6 = 856`)
  - **EXPECTED OUTCOME**: Test FAILS — `pickerPos.top = 856 > 900 - 200 = 700`, list overflows viewport (confirms bug exists)
  - Document counterexample: `openPicker({ bottom: 850 })` → `pickerPos.top = 856`, list rendered at y=856 in a 900px viewport, bottom 256px clipped
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - 文档选择行为与关闭行为不变
  - **IMPORTANT**: Follow observation-first methodology
  - Observe on UNFIXED code:
    - `toggleDoc("doc-1")` on empty `selectedDocIds` → `["doc-1"]`
    - `toggleDoc("doc-1")` on `["doc-1"]` → `[]` (toggle removes)
    - `toggleDoc("doc-1")` twice → back to original state (idempotent pair)
    - `selectedLabel` with 0 selected → `"All documents"`
    - `selectedLabel` with 1 selected → filename of that doc
    - `selectedLabel` with N>1 selected → `"N documents"`
    - Clicking outside the picker overlay → `showDocPicker` becomes `false`
  - Write property-based tests:
    - For any array of doc IDs, `toggleDoc(id)` applied twice returns the original array (symmetric difference property)
    - For any `selectedDocIds` length, `selectedLabel` output format is correct
    - Clicking the backdrop `div.fixed.inset-0` closes the picker
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 3. Fix: 用 DropdownMenu 组件替换手写定位逻辑

  - [x] 3.1 Implement the fix in `apps/web/src/app/qa/page.tsx`
    - Remove `showDocPicker` and `pickerPos` useState declarations
    - Remove the `openPicker` function entirely
    - Add import: `import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@intelligent-doc-qa/ui/components/dropdown-menu"`
    - Wrap the `folder_open` trigger button with `<DropdownMenu>` + `<DropdownMenuTrigger asChild>`, keeping all existing button classNames
    - Place `<DropdownMenuContent>` immediately after `<DropdownMenuTrigger>`, inside `<DropdownMenu>`
    - Inside `<DropdownMenuContent>`: render `<DropdownMenuLabel>Search scope</DropdownMenuLabel>`, `<DropdownMenuItem>` for "All documents" (calls `setSelectedDocIds([])`), `<DropdownMenuSeparator />`, and `<DropdownMenuCheckboxItem>` for each doc in `allDocs` (calls `toggleDoc(doc.documentId)`, `checked={selectedDocIds.includes(doc.documentId)}`)
    - Delete the entire `{showDocPicker && pickerPos && (...)}` block at the bottom of the JSX
    - Keep `selectedDocIds`, `toggleDoc`, `selectedLabel` completely unchanged
    - _Bug_Condition: isBugCondition(input) where `viewportHeight - buttonRect.bottom - 6 < listHeight` AND positioningStrategy = "fixed-below"_
    - _Expected_Behavior: DropdownMenuContent via @base-ui/react/menu Positioner auto-flips upward when space below is insufficient_
    - _Preservation: toggleDoc / selectedDocIds / selectedLabel logic untouched; click-outside close handled by DropdownMenu internally_
    - _Requirements: 2.1, 2.2, 3.1, 3.2, 3.3_

  - [x] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - 底部按钮下拉列表自动向上弹出
    - **IMPORTANT**: Re-run the SAME test from task 1 - do NOT write a new test
    - The test from task 1 encodes the expected behavior: dropdown fully visible in viewport
    - When this test passes, it confirms `DropdownMenuContent` (via `@base-ui/react/menu` Positioner flip) keeps the list within viewport
    - Run bug condition exploration test from step 1
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed — list no longer overflows viewport)
    - _Requirements: 2.1, 2.2_

  - [x] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - 文档选择行为与关闭行为不变
    - **IMPORTANT**: Re-run the SAME tests from task 2 - do NOT write new tests
    - Run preservation property tests from step 2
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions in toggleDoc, selectedLabel, close-on-outside-click)
    - Confirm all tests still pass after fix (no regressions)

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
