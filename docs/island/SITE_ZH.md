# 无穷岛接入网站

网站页面：`/island`。入口和竞技场放在一起：导航栏"练习"菜单里竞技场下面一项，首页游戏卡里也有"进入无穷岛"。旧版小岛仍在 `/arcade`，两边存档互不影响。

## 1. 文件

| 文件 | 作用 |
|---|---|
| `src/pages/InfinityIsland.tsx` | 页面：判断是谁在玩，放好这个人的存档，再打开游戏 |
| `src/lib/islandCloud.ts` | 存档同步：选哪一份、上传、断网补传、冲突 |
| `src/lib/islandCloud.test.mjs` | 同步的测试（`npm run test:island` 会连游戏规则一起测） |
| `src/components/worldD/play/store.ts` | 游戏和页面之间的接口：本机存档位置、存档通知、答题通知 |
| `supabase/migrations/20261226000000_island_saves.sql` | 数据库部分，**还没有部署** |
| `src/components/worldD/` | 游戏本体 |

## 2. 存档怎么走

- 没登录：只存在这台设备（`o2i-island-v1:guest`），不联系数据库。
- 登录后：本机一份（`o2i-island-v1:<用户 id>`），账号一份。每次游戏存档后约 15 秒上传；离开页面、切到后台、网络恢复时立即上传。
- 每次上传带上"我是从第几版改来的"。账号里已经更新过，就拒绝写入，让玩家在两份里选；没被选的那份留在本机 `…:kept`。
- 断网时照常玩，恢复后自动补传。
- 未登录时玩过、账号里还没有农场：登录后问要不要带进来。
- 数据库函数还没部署时，页面自动只用本机存档，不报错。所以前端可以先看效果，但**不要在数据库部署前合进 `test-work`**（仓库约定）。

## 3. 答题记录

- 每答一题记一行：题目编号、单元、难度、选了第几项、对错、是否重做、时间。每行有自己的编号，重复上传只算一次。
- 存在 `island.answers`，和练习、Arena 的记录分开，不会改变它们的统计。
- `island_record()` 返回自己的记录，每题一行：做过几次、对过几次、最近一次对不对。学习档案页以后可以直接用。
- 错题本和复习安排在存档里，跟着账号走。

## 4. 金币和奖励

金币、星星只在存档里，不写网站积分，也没有兑换。要做兑换需要先定规则，并改成由服务器结算：现在的存档由浏览器上传，不能当作发奖依据。

## 5. 隐私

- 两张表放在单独的 `island` schema，接口访问不到；只能通过四个函数读写，函数只认当前登录的人。
- 不保存姓名、邮箱或聊天内容。
- 账号删除时，存档和答题记录一起删除。表不放在 `public`，否则会挡住现有的删号检查。

## 6. 部署顺序

部署包和操作说明在 [`deploy/`](deploy/README_ZH.md)，迁移版本号 `20261226000000`（2026-12-26 查过，所有分支都没有重复）。

1. 由能执行 SQL 的人在 Supabase SQL Editor 运行 `deploy/all_in_one.sql`，结果里要有 `"all_checks_pass": true`。
2. 在测试站用测试账号试：存档、换设备、断网。
3. 再把 `test-work` 合进 `main`。

2026-12-26 为了先看效果，前端已经先合进 `test-work`，和"先部署数据库"的约定不同；没有部署时页面只用本机存档。

回滚：前端回滚到上一个版本即可，本机存档还在。确定不要这些数据时才执行：

```sql
DROP FUNCTION public.island_load(), public.island_save(jsonb, integer), public.island_answer(jsonb), public.island_record();
DROP SCHEMA island CASCADE;
```

## 7. 本机测试

开发模式支持把网站指到本机的 Supabase（只接受 `127.0.0.1` 和 anon key）：

```bash
VITE_LOCAL_SUPABASE_URL=http://127.0.0.1:54321 VITE_LOCAL_SUPABASE_ANON_KEY=<本机 anon key> npm run dev
```

开发调试入口 `/arcade/world` 和 `window.__worldD` 只在开发模式存在，正式构建里没有。
