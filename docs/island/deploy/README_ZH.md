# 无穷岛存档：部署到正式数据库

做的事：给每个账号加一份无穷岛的云存档和答题记录。只新增，不改也不读任何现有的表。不部署时，学生的进度只存在自己的设备里。

需要：能登录 O2I 的 Supabase 项目，并且能执行 SQL。大约 2 分钟。

## 步骤

1. 打开 O2I 项目的 SQL Editor，新建一个空白查询：https://supabase.com/dashboard/project/lxoaeaewcrshjkigzyqe/sql/new
2. 把 `all_in_one.sql` 的**全部内容**复制进去，点 Run。
   - 如果弹窗提醒这段 SQL 有风险，是因为里面有收回权限（REVOKE）和"账号删除时一起删存档"的设置。确认粘贴的是这个文件，再继续运行。
   - 不要只选中一部分运行。
3. 看结果：有 `"all_checks_pass": true` 就是成功。把结果截图或复制下来发回。

## 没成功怎么办

- 报错时，数据库会保持原样，什么都没有改。把报错文字原样发回，不要自己改 SQL 再试。
- 报 `Preflight failed`：已经部署过，或数据库和预期不一样。单独运行 `20_verify_readonly.sql`（只读）看是不是已经成功。
- 不要重复运行。重复运行会被拒绝，不会弄坏东西。

## 文件

| 文件 | 作用 |
|---|---|
| `all_in_one.sql` | 预检、部署、验收合在一起，一次粘贴。平时用这个 |
| `00_preflight_readonly.sql` → `10_deploy.sql` → `20_verify_readonly.sql` | 分三步的版本，内容相同，二选一 |

仓库约定是分三步。这里多给一个合并版，是为了只粘贴一次：预检不通过会自动停下，整个过程在一个事务里。

这些文件由 `node scripts/generate-island-deploy.mjs` 生成。改了迁移要重新生成。

## 撤销

一般不需要：前端退回上一版即可。确定不要存档数据时才执行（会永久删除所有云存档），SQL 在 `docs/island/SITE_ZH.md` 第 6 节，还要删掉 `supabase_migrations.schema_migrations` 里 `20261226000000` 这一行。

## 部署记录

| 时间 | 执行人 | 验收结果 |
|---|---|---|
| 2026-12-27（收到结果 18:32 UTC） | Reeva | `all_checks_pass: true`，7 项全部通过。部署后从外部只读确认：接口已能找到 `island_load`、`island_record`，未登录调用被拒（42501）。登录后的存档和换设备还没测 |

本机试跑（2026-12-26，PostgreSQL 16 空数据库，不是 Supabase）：部署和验收通过；未登录调用被拒；两个账号互相看不到；旧版本不能覆盖新存档；重复运行被拒；粘贴时换行变成 CRLF 也能通过。
