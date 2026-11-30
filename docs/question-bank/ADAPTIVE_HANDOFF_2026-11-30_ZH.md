# 交接：审计已发布题 + 加强练习自适应（#78）

写于 2026-11-30，给 Reeva 在 Mac 本地开的 Claude Code 会话。上一段工作在云端会话里做，云端连不了生产库，所以从这里接着在本地做。

**开工**：`cd ~/Projects/o2i && git checkout test-work && git pull origin test-work`。小改动可直接推 `test-work`，大改动在 `reeva` 分支做再走 PR（见 `AGENTS.md`）。

## 必须遵守

- 生产库只读。查询一律用 `scripts/question-bank/readonly-query.mjs`（API `read_only` + `BEGIN READ ONLY` 两道限制）或 `scripts/arena/legacy/quality-audit.mjs`。令牌从 `SUPABASE_ACCESS_TOKEN` 或 `~/.supabase/access-token` 读，不要打印、不要写进文件。
- 题目内容（题干、选项、答案、解析）不进 Git、不进 Issue。逐题明细写到仓库外私有目录 `~/Documents/O2I-private/…`；仓库里只写题号和结论。
- 数据库结构改动：先在 #78 占迁移版本号（目前最新是 `20261115000000`），写迁移 + 生成"只读预检 → 单事务部署 → 只读验收"部署包，交给 Reeva 在 Supabase SQL Editor 执行；部署记录写进对应 `docs/question-bank/production/<名称>/README_ZH.md`。迁移要兼容正式站上在跑的旧前端。
- 测试站和正式站共用一个数据库。撤回 / 发布题目会立刻影响学生，先跟 Reeva 确认清单。

## 现状（截至 2026-11-30）

- 已发布 450 道，未发布 23 道（13 道撤回待改 + 10 道草稿扣下），来自 Brian 11-21 的全面审查：`docs/question-bank-audit-2026-11-21.md`。旧 Arena 导入的 386 道全部发布。
- 已上线的练习改动：选项发题时随机打乱并冻结（#24，`docs/question-bank/production/option-order/`）；无限练习新题出完后继续出做过的题，先错题、再最久没做的（#44，`docs/question-bank/production/continuous-repeat/`）。
- 上次审计（11-14，当时 165 道已发布）：旧 Arena 题无缺图；另一批题里 2 道"题干提到表格但没有表格"、2 道"提到图但 requires_figure=false"，还没处理。审计规则 11-15 已补上 "is shown"、"use the graph/table"、"the values below"。

## 第 1 步：审计已发布的 450 道题

```sh
mkdir -m 700 -p ~/Documents/O2I-private/arena-legacy/quality-audit
node scripts/arena/legacy/quality-audit.mjs ~/Documents/O2I-private/arena-legacy/quality-audit
```

- 终端只打印汇总；逐题结果在私有目录的 JSON 里（`items[].issues`）。
- **缺图 / 缺表**：看 `figure_language_without_image`、`table_language_without_table`、`requires_figure_without_image`、`image_load_*`。规则是关键词匹配，会漏、会误报：再对已发布题干做一次宽松扫描（graph / shown / figure / diagram / table / below / above / curve / sketch），在本地逐条人工判断。上次的做法：表格写在题干里（Markdown `|`）算有表；"polar curve"、"what curve is r=2" 这类不需要图。
- **难度**：两条线一起看。
  1. 编辑判断：每个 Topic 的难度分布是否离谱（比如全是 easy），抽读标注可疑的题。
  2. 实际数据：`node scripts/question-bank/readonly-query.mjs scripts/question-bank/survey/question-stats.sql`，第一次作答答对率明显和标注相反的（例如 hard 但几乎都对、easy 但多数错）列出来。作答少于约 5 次的不下结论。
- 结论写进 `docs/question-bank-audit-2026-12-XX.md`（只写题号、问题、建议改法），清单给 Reeva 确认后再在后台撤回或改难度（改难度要走新版本 + 发布流程，已发布版本不原地改）。

## 第 2 步：数据摸底

```sh
for f in coverage skills attempts difficulty; do node scripts/question-bank/readonly-query.mjs scripts/question-bank/survey/$f.sql; done
```

| 查询 | 回答的问题 |
|---|---|
| `coverage.sql` | 每个 Topic 各难度有几道题，哪里是空的 |
| `skills.sql` | 每个 AP 数学实践技能（1.A、2.B…，不是内容子技能）有几道题 |
| `attempts.sql` | 一共多少作答、多少人、每人答题量分布、计时完整的比例、练习模式分布（含测试账号） |
| `difficulty.sql` | easy / medium / hard 的实际答对率和用时，标注是否有区分度 |

这 5 个查询（含第 1 步的 `question-stats.sql`）还没在真实数据库上跑过：本地测试库验证被打断了。如果报列名错误，对照 `supabase/migrations/` 修 SQL，`npm` 无需安装，`node --test scripts/question-bank/readonly-query.test.mjs` 检查格式。

摸底结论写进 `docs/question-bank/ADAPTIVE_DATA_2026-12-XX_ZH.md`，并据此决定：答题量够不够做难度校准；哪些 Topic × 难度要补题。

## 第 3–6 步：自适应改进（按顺序，每步单独上线）

现在的规则：
- 5 题练习：`start_question_practice`（`supabase/migrations/20261026000000_question_practice_adaptation_v2.sql`，课程版本在 `20261028000000_course_topic_practice.sql` 包装）。信号来自 `question_practice_signals()`：每 Topic 最近 10 题对错 → 目标难度；第 1、2 题分别补最近答错 / 答得慢的技能。
- 无限练习：`question_practice_issue_next`（最新定义在 `20261115000000_question_practice_continuous_repeat.sql`）。Topic 状态来自 `question_practice_topic_status`（最近 6 道新题的第一次作答）；错一题降难度、连对三题升；每第 5 题复习 3 天前答对过的题。
- 前端 `src/lib/studentPractice.ts` 会严格校验出题原因（`kind` 必须是已知值）。新增原因要么用已有 `kind` 加新字段（#44 的做法：`kind:'continue'` + `repeat`），要么先上前端再上数据库，否则正式站旧前端会报错。

1. **错题间隔复习**：答错的题按 1 / 3 / 7 天间隔再出，连续答对后拉长间隔；不再等新题出完。两种练习都要。先只改选题函数，不加表。
2. **统一掌握度模型**：类似 Elo——学生在每个 Topic（可选：每个技能）有能力分，每道题有难度分，每次作答两边更新。5 题练习、无限练习、Arena 共用；题目难度分随数据校准，可在后台显示"实际难度"。需要新表和迁移，先出设计文档给 Reeva 看。答题量太少时先用编辑标注作为初值。
3. **按课程进度选 Topic**：自由练习优先学生正在学 / 刚学过的单元（课程进度数据在课程相关表），再穿插前面的复习；现在是按 Topic 编号兜底。
4. **补题**：按第 2 步的缺口补，走 `docs/question-bank/workflow-v5/O2I_AI_ASSISTED_PRACTICE_PROBLEM_WORKFLOW_V5_ZH.md`（人工审核见同目录 `O2I_HUMAN_REVIEW_SOP_ZH.md`） 流程：存草稿 → 人工审核 → 发布前跑第 1 步审计。不要直接发布 AI 生成的题。

每步：写测试（DB 验收放进 `scripts/course-content-db.test.mjs` 的可选组，参照 `scripts/practice-continuous-repeat-db.acceptance.mjs`），本地一次性数据库跑通，再出部署包。本地数据库测试需要 Docker（`npm run test:practice:continuous-repeat:db` 等）。

## 未完成的小事

- `scripts/practice-option-order-db.acceptance.mjs`：11-30 改成只对"恰好一个正确选项"的题判分，修一个偶发失败（Arena 的故意坏题被 5 题练习抽到时 submit 会报 "no unique correct answer"）。改后还没重跑，跑一次 `npm run test:practice:continuous-repeat:db` 确认。
- 23 道未发布题谁来改：等 Reeva 定。
- #30 题目配图（题干 / 选项上传图片）还没开始。
