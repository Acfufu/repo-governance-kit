# LESSONS.md — 动态工程错题本

> **AI 改码前必读**（总行数硬上限 **<= {{LESSONS_MAX_LINES}} 行**，达 **{{LESSONS_WARN_LINES}} 行**出非阻塞预警 `HINT`）。
> - **边界**：外部宿主/运行时客观事实记入 `docs/FACTS.md`；人类已拍板产品/架构取舍记入 `docs/DECISIONS.md`；本文件只记**本仓开发/验证暴露的失误模式与 `Done right` 正例**。
> - **三级升格漏斗**：
>   - **L1**：按 `Seen N× / Dd (YYYY-MM-DD, ...)` 记累计命中 `N` 与不同日期数 `D`（同日再踩只加 `N`）。
>   - **L2**：**慢性线**（`D >= {{CHRONIC_DAYS}}`）强制升格进 `AGENTS.md` 并移出；**急性线**（`N >= {{ACUTE_HITS}} && D < {{CHRONIC_DAYS}}`）出提醒由维护者裁决。
>   - **L3**：能写成正则/AST/单测的优先升格进 `{{TOOLS_DIR}}/` 并移出本文件。

## Active Lessons

<!-- 条目格式：
1. **一句话提炼的反模式/铁律**
   - 事故摘要与根因。**规则**：可执行约束；Done right：正例提交/测试名。
   - Seen 1× / 1d (YYYY-MM-DD).
-->
