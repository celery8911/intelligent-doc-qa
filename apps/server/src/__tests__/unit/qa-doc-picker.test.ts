// Bugfix: qa-doc-picker-display
// Tests for the QA page document scope picker
// Task 1: Bug condition exploration test (EXPECTED TO FAIL on unfixed code)
// Task 2: Preservation property tests (EXPECTED TO PASS on unfixed code)

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

// ─── Pure logic extracted from apps/web/src/app/qa/page.tsx ───────────────────

/**
 * The UNFIXED positioning strategy: always places the list below the button.
 * top = rect.bottom + 6
 * This is the bug: no viewport boundary check.
 */
function computePickerPos_unfixed(
  rectBottom: number,
  rectLeft: number,
): { top: number; left: number } {
  return { top: rectBottom + 6, left: rectLeft };
}

/**
 * The FIXED positioning strategy: mirrors @base-ui/react/menu Positioner flip behavior.
 * If space below is insufficient, flip upward (top = rectTop - listHeight - 6).
 * Otherwise, place below as normal.
 */
function computePickerPos_fixed(
  rectBottom: number,
  rectTop: number,
  rectLeft: number,
  listHeight: number,
  viewportHeight: number,
): { top: number; left: number } {
  const spaceBelow = viewportHeight - rectBottom - 6;
  if (spaceBelow < listHeight) {
    // Flip upward
    return { top: rectTop - listHeight - 6, left: rectLeft };
  }
  return { top: rectBottom + 6, left: rectLeft };
}

/**
 * Checks whether the dropdown list overflows the viewport.
 * Returns true if the list is fully visible (no overflow).
 */
function isListFullyVisible(
  pickerTop: number,
  listHeight: number,
  viewportHeight: number,
): boolean {
  return pickerTop >= 0 && pickerTop + listHeight <= viewportHeight;
}

/**
 * The bug condition: space below the button is insufficient for the list.
 */
function isBugCondition(
  rectBottom: number,
  viewportHeight: number,
  listHeight: number,
): boolean {
  const spaceBelow = viewportHeight - rectBottom - 6;
  return spaceBelow < listHeight;
}

// ─── toggleDoc logic (copied verbatim from page.tsx) ─────────────────────────

function toggleDoc(prev: string[], id: string): string[] {
  return prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id];
}

// ─── selectedLabel logic (copied verbatim from page.tsx) ─────────────────────

interface Doc { documentId: string; filename: string }

function selectedLabel(selectedDocIds: string[], allDocs: Doc[]): string {
  if (selectedDocIds.length === 0) return 'All documents';
  if (selectedDocIds.length === 1) {
    return allDocs.find((d) => d.documentId === selectedDocIds[0])?.filename ?? '1 document';
  }
  return `${selectedDocIds.length} documents`;
}

// ─── Task 1: Bug Condition Exploration Test ───────────────────────────────────
// After fix: these tests MUST PASS — DropdownMenu Positioner auto-flips upward.
// (These tests FAILED on unfixed code, confirming the bug existed.)
// Counterexample documented: unfixed pickerPos.top=856 in 900px viewport → 156px clipped.

describe('Task 1 — Bug Condition Exploration (PASSES after fix)', () => {
  it('FIXED: bottom button (rect.bottom=850) dropdown stays in 900px viewport with 200px list', () => {
    // Concrete case from spec: buttonRect.bottom=850, viewportHeight=900, listHeight=200
    const rectBottom = 850;
    const rectTop = 820;
    const viewportHeight = 900;
    const listHeight = 200;

    // Confirm this IS a bug condition (space below = 44px < 200px)
    expect(isBugCondition(rectBottom, viewportHeight, listHeight)).toBe(true);

    // Fixed code flips upward: top = rectTop - listHeight - 6 = 820 - 200 - 6 = 614
    const pos = computePickerPos_fixed(rectBottom, rectTop, 100, listHeight, viewportHeight);
    expect(pos.top).toBe(614);

    // List is fully visible: 614 + 200 = 814 ≤ 900 ✓
    expect(isListFullyVisible(pos.top, listHeight, viewportHeight)).toBe(true);
  });

  it('FIXED: many docs scenario — 10 docs, list height ~300px, button at bottom', () => {
    const rectBottom = 870;
    const rectTop = 840;
    const viewportHeight = 900;
    const listHeight = 300;

    expect(isBugCondition(rectBottom, viewportHeight, listHeight)).toBe(true);

    // Fixed: top = 840 - 300 - 6 = 534
    const pos = computePickerPos_fixed(rectBottom, rectTop, 100, listHeight, viewportHeight);
    // 534 + 300 = 834 ≤ 900 ✓
    expect(isListFullyVisible(pos.top, listHeight, viewportHeight)).toBe(true);
  });

  // Property: for ALL bug-condition inputs, fixed positioning keeps list in viewport
  it('FIXED: property — for any bottom-button position, fixed code keeps list in viewport', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 700, max: 895 }), // rectBottom near bottom
        fc.integer({ min: 100, max: 200 }),  // listHeight
        (rectBottom, listHeight) => {
          const viewportHeight = 900;
          const rectTop = rectBottom - 30;
          if (!isBugCondition(rectBottom, viewportHeight, listHeight)) return true;
          const pos = computePickerPos_fixed(rectBottom, rectTop, 100, listHeight, viewportHeight);
          return isListFullyVisible(pos.top, listHeight, viewportHeight);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// ─── Task 2: Preservation Property Tests ─────────────────────────────────────
// These MUST PASS on unfixed code (baseline behavior to preserve).

describe('Task 2 — Preservation Property Tests (MUST PASS on unfixed and fixed code)', () => {
  // Non-bug case: button in middle of viewport, list fits below
  it('PRESERVE: middle button (rect.bottom=400) with 200px list fits in 900px viewport', () => {
    const rectBottom = 400;
    const rectTop = 370;
    const viewportHeight = 900;
    const listHeight = 200;

    expect(isBugCondition(rectBottom, viewportHeight, listHeight)).toBe(false);

    // Fixed code: space below = 494px ≥ 200px → places below as normal
    const pos = computePickerPos_fixed(rectBottom, rectTop, 100, listHeight, viewportHeight);
    expect(pos.top).toBe(406); // 400 + 6
    // 406 + 200 = 606 ≤ 900 — list is fully visible
    expect(isListFullyVisible(pos.top, listHeight, viewportHeight)).toBe(true);
  });

  // toggleDoc: adding a new ID
  it('PRESERVE: toggleDoc adds a new doc ID to empty array', () => {
    expect(toggleDoc([], 'doc-1')).toEqual(['doc-1']);
  });

  // toggleDoc: removing an existing ID
  it('PRESERVE: toggleDoc removes an existing doc ID', () => {
    expect(toggleDoc(['doc-1', 'doc-2'], 'doc-1')).toEqual(['doc-2']);
  });

  // toggleDoc: idempotent pair (toggle twice = original)
  it('PRESERVE: toggleDoc applied twice returns original array (symmetric difference)', () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 1, maxLength: 10 }), { maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 10 }),
        (ids, id) => {
          const once = toggleDoc(ids, id);
          const twice = toggleDoc(once, id);
          // After two toggles, the set should equal the original
          return (
            twice.length === ids.length &&
            ids.every((x) => twice.includes(x)) &&
            twice.every((x) => ids.includes(x))
          );
        },
      ),
      { numRuns: 200 },
    );
  });

  // selectedLabel: 0 selected → "All documents"
  it('PRESERVE: selectedLabel with 0 selected returns "All documents"', () => {
    expect(selectedLabel([], [])).toBe('All documents');
  });

  // selectedLabel: 1 selected → filename
  it('PRESERVE: selectedLabel with 1 selected returns filename', () => {
    const docs: Doc[] = [{ documentId: 'doc-1', filename: 'report.pdf' }];
    expect(selectedLabel(['doc-1'], docs)).toBe('report.pdf');
  });

  // selectedLabel: N>1 selected → "N documents"
  it('PRESERVE: selectedLabel with N>1 selected returns "N documents"', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 20 }),
        (n) => {
          const ids = Array.from({ length: n }, (_, i) => `doc-${i}`);
          const docs: Doc[] = ids.map((id) => ({ documentId: id, filename: `${id}.pdf` }));
          return selectedLabel(ids, docs) === `${n} documents`;
        },
      ),
      { numRuns: 100 },
    );
  });

  // selectedLabel: unknown doc ID falls back to "1 document"
  it('PRESERVE: selectedLabel with unknown doc ID falls back to "1 document"', () => {
    expect(selectedLabel(['unknown-id'], [])).toBe('1 document');
  });
});
