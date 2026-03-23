# QA Doc Picker Display Bugfix Design

## Overview

QA 页面底部的文档选择器下拉列表使用手写 `fixed` 定位 + `getBoundingClientRect()` 计算位置，当触发按钮位于视口底部时，列表向下展开超出视口被截断。

修复策略：用项目组件库中已有的 `DropdownMenu` 组件（基于 `@base-ui/react/menu`）替换手写定位逻辑。该组件内置 `MenuPrimitive.Positioner`，可自动检测视口边界并在空间不足时向上弹出。

## Glossary

- **Bug_Condition (C)**：触发 bug 的条件 —— 触发按钮位于视口底部，`fixed` 定位将列表放在按钮正下方导致超出视口
- **Property (P)**：期望行为 —— 下拉列表始终完整显示在视口内，空间不足时自动向上弹出
- **Preservation**：不受本次修复影响的现有行为 —— 文档选择逻辑（`selectedDocIds`/`toggleDoc`）、点击外部关闭、按钮标签显示
- **openPicker**：`apps/web/src/app/qa/page.tsx` 中通过 `getBoundingClientRect()` 计算 `pickerPos` 并设置 `showDocPicker=true` 的函数，修复后将被删除
- **showDocPicker / pickerPos**：控制手写下拉列表显示位置的状态，修复后将被删除
- **DropdownMenu**：`packages/ui/src/components/dropdown-menu.tsx` 中基于 `@base-ui/react/menu` 封装的组件，`Positioner` 自动处理视口边界

## Bug Details

### Bug Condition

当用户点击位于页面底部输入区域的文档选择按钮时，`openPicker` 函数将下拉列表定位在 `top = rect.bottom + 6`，即按钮正下方。若按钮距视口底部距离不足以容纳列表高度（最大 `max-h-64` = 256px），列表将超出视口被截断。

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type { buttonRect: DOMRect, viewportHeight: number, listHeight: number }
  OUTPUT: boolean

  spaceBelow := viewportHeight - input.buttonRect.bottom - 6
  RETURN spaceBelow < input.listHeight
         AND positioningStrategy = "fixed-below"
END FUNCTION
```

### Examples

- 触发按钮 `rect.bottom = 850`，视口高度 900px，列表需要 200px → 下方仅剩 44px，列表被截断（bug）
- 触发按钮 `rect.bottom = 400`，视口高度 900px，列表需要 200px → 下方剩余 494px，列表正常显示（非 bug）
- 文档数量为 10 条，列表高度超过 256px → 即使有滚动条，起始位置已超出视口，用户无法滚动到顶部（bug）
- 文档数量为 0 → 列表极短，不触发 bug（边界情况）

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- 用户在下拉列表中选择或取消选择文档，`selectedDocIds` 状态正确更新，按钮标签（`selectedLabel`）正确反映选中数量
- 用户点击下拉列表外部区域，列表自动关闭
- 触发按钮在上方/中部区域且下方空间充足时，列表仍向下展开
- "All documents" 选项点击后清空 `selectedDocIds`

**Scope:**
所有不涉及视口边界检测的行为均不受本次修复影响，包括：
- 文档多选逻辑（`toggleDoc`）
- 按钮样式与标签显示（`selectedLabel`）
- 建议词 chip 点击行为
- 文件上传功能

## Hypothesized Root Cause

基于 bug 描述，根本原因是：

1. **静态向下定位**：`openPicker` 始终将列表放在 `top = rect.bottom + 6`，没有检测视口剩余空间
   - 正确做法：检测 `window.innerHeight - rect.bottom` 是否足够，不足则改为 `bottom = window.innerHeight - rect.top + 6`

2. **未使用组件库现有能力**：项目已有 `DropdownMenu` 组件，其 `Positioner` 基于 `@base-ui/react/menu` 内置 flip/collision 检测，无需手动计算

3. **手写状态冗余**：`showDocPicker` 和 `pickerPos` 两个状态完全可由 `DropdownMenu` 的受控/非受控模式替代，增加了维护成本

## Correctness Properties

Property 1: Bug Condition - 下拉列表始终在视口内完整显示

_For any_ 触发按钮位置（无论位于视口顶部、中部还是底部），使用 `DropdownMenu` 组件后，下拉列表的弹出层 SHALL 始终完整显示在视口内：下方空间充足时向下展开，下方空间不足时自动向上弹出，不出现被视口截断的情况。

**Validates: Requirements 2.1, 2.2**

Property 2: Preservation - 文档选择行为不变

_For any_ 用户在下拉列表中的交互（选择文档、取消选择、选择 All documents、点击外部关闭），修复后的代码 SHALL 产生与修复前完全相同的 `selectedDocIds` 状态变化和 UI 反馈，保留所有现有的文档选择功能。

**Validates: Requirements 3.1, 3.2, 3.3**

## Fix Implementation

### Changes Required

**File**: `apps/web/src/app/qa/page.tsx`

**Specific Changes**:

1. **删除冗余状态**：移除 `showDocPicker`、`pickerPos` 两个 `useState`

2. **删除 `openPicker` 函数**：整个函数不再需要

3. **新增 import**：从组件库引入 `DropdownMenu`、`DropdownMenuTrigger`、`DropdownMenuContent`、`DropdownMenuCheckboxItem`、`DropdownMenuItem`、`DropdownMenuLabel`、`DropdownMenuSeparator`

4. **替换触发按钮**：将原 `<button onClick={openPicker}>` 包裹在 `<DropdownMenu>` + `<DropdownMenuTrigger asChild>` 中，保留按钮原有样式

5. **替换下拉内容**：删除页面底部手写的 `{showDocPicker && pickerPos && (...)}` 块，改为在触发按钮旁边放置 `<DropdownMenuContent>`，内部使用 `DropdownMenuCheckboxItem` 渲染文档列表，`DropdownMenuItem` 渲染 "All documents" 选项

6. **保留选择逻辑**：`selectedDocIds`、`toggleDoc`、`selectedLabel` 完全不变，仅将 `onClick` 处理器从手写按钮迁移到对应的 `DropdownMenuCheckboxItem`/`DropdownMenuItem`

## Testing Strategy

### Validation Approach

两阶段策略：先在未修复代码上运行探索性测试，确认 bug 根因；再验证修复后的正确性和保留性。

### Exploratory Bug Condition Checking

**Goal**：在未修复代码上暴露反例，确认根因是静态向下定位而非其他原因。

**Test Plan**：模拟触发按钮位于视口底部的场景，断言下拉列表的 `top` 值超出视口高度。在未修复代码上运行，预期失败（列表超出视口）。

**Test Cases**:
1. **底部按钮测试**：mock `getBoundingClientRect` 返回 `bottom=850`，视口高度 900px，断言列表 `top` 值 > 视口高度（将在未修复代码上失败）
2. **大量文档测试**：渲染 20 条文档，触发按钮在底部，断言列表完整可见（将在未修复代码上失败）
3. **中部按钮测试**：mock `getBoundingClientRect` 返回 `bottom=400`，断言列表向下展开（未修复代码上应通过，用于对比）

**Expected Counterexamples**:
- 列表 `style.top` 值超过 `window.innerHeight`，导致列表在视口外渲染
- 可能原因：`pickerPos.top = rect.bottom + 6` 无视口边界检测

### Fix Checking

**Goal**：验证对所有满足 bug 条件的输入，修复后函数产生期望行为。

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := renderDocPicker_fixed(input)
  ASSERT dropdownListIsFullyVisible(result)
  ASSERT dropdownOpensUpward(result)  // 当下方空间不足时
END FOR
```

### Preservation Checking

**Goal**：验证对所有不满足 bug 条件的输入，修复后行为与修复前完全一致。

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT toggleDoc_original(input) = toggleDoc_fixed(input)
  ASSERT selectedLabel_original(input) = selectedLabel_fixed(input)
END FOR
```

**Testing Approach**：推荐使用属性测试，因为：
- 可自动生成大量文档 ID 组合，覆盖边界情况
- 对 `toggleDoc` 的幂等性和正确性提供强保证
- 确保 `selectedLabel` 在任意 `selectedDocIds` 组合下输出正确

**Test Cases**:
1. **选择逻辑保留**：对任意文档 ID 列表，`toggleDoc` 的添加/移除行为与修复前一致
2. **标签显示保留**：`selectedLabel` 在 0/1/多个选中时显示正确文本
3. **关闭行为保留**：点击 `DropdownMenuContent` 外部，列表关闭（`@base-ui/react/menu` 内置行为）

### Unit Tests

- 测试 `toggleDoc`：添加新 ID、移除已有 ID、空数组边界情况
- 测试 `selectedLabel`：0 个选中显示 "All documents"，1 个显示文件名，多个显示数量
- 测试 `DropdownMenuCheckboxItem` 的 `checked` 状态与 `selectedDocIds` 同步

### Property-Based Tests

- 生成随机文档 ID 集合，验证 `toggleDoc` 满足集合对称差语义（toggle 两次等于不变）
- 生成随机 `selectedDocIds` 长度，验证 `selectedLabel` 输出格式正确
- 生成随机视口尺寸和按钮位置，验证 `DropdownMenuContent` 始终在视口内（依赖 `@base-ui/react/menu` 的 Positioner）

### Integration Tests

- 完整渲染 QA 页面，点击底部文档选择按钮，验证下拉列表向上弹出且完整可见
- 选择多个文档后提交问题，验证 `documentIds` 正确传入 `useChat`
- 切换会话后，验证 `selectedDocIds` 状态保持不变（不被重置）
