# Bugfix Requirements Document

## Introduction

QA 页面底部输入区域的文档范围选择器（folder_open 按钮）点击后弹出的下拉列表显示不完整。下拉列表使用 `fixed` 定位并通过 `getBoundingClientRect()` 计算位置，当触发按钮位于页面底部时，下拉列表向下展开会超出视口边界，导致部分选项被截断或遮挡，用户无法看到所有文档选项。

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN 用户点击位于页面底部输入区域的 folder_open 文档选择按钮 THEN 系统将下拉列表定位在按钮正下方（top = rect.bottom + 6），导致列表超出视口底部被截断
1.2 WHEN 下拉列表内文档数量较多时 THEN 系统虽设置了 max-h-64 和 overflow-y-auto，但因列表起始位置已超出或接近视口底部，用户仍无法滚动查看所有选项

### Expected Behavior (Correct)

2.1 WHEN 用户点击位于页面底部输入区域的 folder_open 文档选择按钮 THEN 系统 SHALL 检测视口剩余空间，若下方空间不足则将下拉列表定位在按钮上方展开（向上弹出）
2.2 WHEN 下拉列表内文档数量较多时 THEN 系统 SHALL 确保下拉列表完整显示在视口内，用户可通过滚动查看所有文档选项

### Unchanged Behavior (Regression Prevention)

3.1 WHEN 用户点击位于页面上方或中部区域的文档选择按钮且下方空间充足 THEN 系统 SHALL CONTINUE TO 将下拉列表定位在按钮正下方展开
3.2 WHEN 用户在下拉列表中选择或取消选择文档 THEN 系统 SHALL CONTINUE TO 正确更新 selectedDocIds 状态并反映在按钮标签上
3.3 WHEN 用户点击下拉列表外部区域 THEN 系统 SHALL CONTINUE TO 关闭下拉列表
