# 无穷岛：安装、运行、开发、维护

像素风数学冒险游戏。代码在 `src/components/worldD/`，网站页面是 `/island`。接入网站的部分见 [SITE_ZH.md](SITE_ZH.md)。

`/arcade` 上的旧版小岛（`src/components/Island*.tsx`）是另一套代码，两边互不影响。

## 1. 安装和运行

需要 Node.js 22 和 npm。

```bash
npm install
```

```bash
npm run dev
```

| 地址 | 用途 |
|---|---|
| http://localhost:8080/island | 玩家看到的页面 |
| http://localhost:8080/arcade/world | 开发入口：带调试工具，存档单独放 |

正式构建：

```bash
npm run build
```

构建结果里没有 `/arcade/world` 和调试工具。游戏单独成包（压缩后约 450 KB），打开 `/island` 时才下载。

## 2. 测试

```bash
npm run test:island
```

```bash
npx tsc --noEmit -p tsconfig.app.json
```

第一个测存档同步、游戏规则、剧情数据和宠物动作，第二个是类型检查。改完后还要在浏览器里实际玩一遍。

### 2.1 改了房子之后

正式版不现场画房子，而是读一份画好的数据 `src/components/worldD/assets/houses.bin`，这样打开游戏能快 10 秒左右。改了任何建筑外观，都要重新生成并一起提交（约 1 分钟）：

```bash
npm run island:houses
```

只检查这份数据是不是最新：

```bash
npm run island:houses -- --check
```

加了建筑、码头或地标，还要更新位置数据 `assets/facts.json`：

```bash
npm run island:facts
```

开发模式不读房子数据，改动马上能看到。忘了重新生成的话，开发时是新样子，正式版还是旧样子。

## 3. 代码在哪里

| 想改什么 | 文件（都在 `src/components/worldD/` 下） |
|---|---|
| 主循环、镜头、走路、遮挡 | `WorldD.tsx` |
| 地形、道路、海岸数据 | `assets/world.json`、`world.ts`、`land11.ts`～`land16.ts`（16 是椰林岛的小屋和小船） |
| 地面画法 | `paint.ts`、`ground11.ts`、`ground12.ts`、`farmGround.ts` |
| 建筑外观 | `play/isles.ts`、`play/isles14.ts`，画法在 `src/viewlab/art/`；**改完要重新打包，见 2.1** |
| 室内 | `play/rooms*.ts`（摆放）、`play/furn*.ts`（家具）、`play/room.ts`（规则） |
| 树、岩石、野外 | `play/flora.ts`、`play/grove.ts`、`play/wild.ts`、`play/bluff.ts`、`play/rock.ts` |
| 光照、四季、天气 | `play/sky.ts`、`light.ts` |
| 人物名字、编号、年龄、职业、称呼 | `play/who.ts`（对话里怎么称呼在 `play/names.ts`） |
| 人物外观、住处、日常对话 | `play/people.ts`、`play/cast14.ts`、`play/chat16.ts`；人物关系在 `play/ties.ts` |
| 人物日程 | `play/town.ts`；动作在 `play/folk.ts` |
| 主线和小故事 | `play/story.ts`、`play/favours.ts`；过场演出在 `play/scenes16.ts`、`play/scenes16b.ts` |
| 种地规则、价格、存档格式 | `play/sim.ts`、`play/items.ts` |
| 答题界面 | `play/Quiz.tsx` |
| 其他界面 | `play/Ui.tsx`、`play/WorldMap.tsx`、`play/Decor.tsx`、`play/skin.ts` |

题目来自网站题库 `src/lib/precalculus.ts` 和 `src/lib/practiceUnits.ts`，游戏只读取，不修改。发现的错题在 `play/bankFixes.ts` 里只对游戏内显示做更正。

## 4. 规则

- **比例**：1 个精灵像素 = 1 个世界像素，室外镜头固定 2 倍，地图 6400×4800。不要单独拉伸或压缩某个素材。
- **人物 ID 不变**：只改 `who.ts` 里的显示名。对话里写 `{id}`，会自动换成名字。
- **存档要能读旧的**：给存档加字段时，在 `sim.ts` 的读取函数里补默认值，不要改旧字段的意思。
- **文字都写两种语言**：`t('English', '中文')`。英文按美国高中生的说法写，不逐字翻译。
- **金币只在岛上用**，和网站积分没有关系。要兑换先定规则，见 SITE_ZH.md 第 4 节。
- 加了新汉字后，如果界面里出现方框，说明像素字体缺这个字，需要重新生成字体子集。

## 5. 调试工具

只在开发模式有，在浏览器控制台里用：

```js
__worldD.place(3276, 3520)  // 走到某个坐标
__worldD.enter('B02')       // 进建筑；enter(null) 出来
__worldD.setTime(21)        // 几点
__worldD.setDay(44)         // 第几天，14 天一季
__worldD.weather('rain')    // 天气
```

## 6. 素材来源

- 画面全部由代码画出，或由本项目自己的脚本生成（`tools/island-art/`、`src/viewlab/`），没有使用其他游戏的素材。
- 像素字体 `isle-dot.woff2` 是 Fusion Pixel 的子集，SIL OFL 1.1 许可，按许可要求改了名字；许可全文在 `assets/isle-dot-OFL.txt`。
- 数学题的出处写在题库里（OpenStax、AMC 等），游戏里沿用。

## 7. 常见问题

| 现象 | 处理 |
|---|---|
| 登录后标题页写“存在本机” | 数据库部分还没部署，见 SITE_ZH.md 第 6 节 |
| 换季后屋顶几十秒后才有雪 | 正常，房子在后台重画 |
| 改了代码页面没变 | 刷新页面；仍不变就重启 `npm run dev` |
