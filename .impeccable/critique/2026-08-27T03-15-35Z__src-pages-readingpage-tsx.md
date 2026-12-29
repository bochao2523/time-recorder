---
target: 阅读板块
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
timestamp: 2026-08-27T03-15-35Z
slug: src-pages-readingpage-tsx
---
Method: dual-agent (A: /root/reading_design_review · B: /root/reading_detector_evidence)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|------:|-----------|
| 1 | Visibility of System Status | 3 | 计时、进度、校验与通知明确；选中书籍与禁用原因不够就地。 |
| 2 | Match System / Real World | 4 | 书架—计时—结束填页码贴合真实阅读；但不支持重读旧页。 |
| 3 | User Control and Freedom | 2 | 有暂停、继续和删除确认；但起始页被锁定，弹层缺少完整焦点管理。 |
| 4 | Consistency and Standards | 2 | 主页遵循 Time Depot，专注与结束页转为通用深色蓝粉风格。 |
| 5 | Error Prevention | 3 | 数值边界、重复书籍、删除确认都较好；取消“已读完”不会恢复之前页码。 |
| 6 | Recognition Rather Than Recall | 2 | 卡片选中无明显状态，用户需记住自己选了哪本书。 |
| 7 | Flexibility and Efficiency | 2 | 开始可见书籍很快；长书架缺少搜索、过滤和最近阅读。 |
| 8 | Aesthetic and Minimalist Design | 3 | 材质和层级有辨识度；书架、四组分析与管理混在一条长页。 |
| 9 | Error Recovery | 3 | 错误文案和高风险确认良好；非线性页码和弹层退出恢复仍弱。 |
| 10 | Help and Documentation | 2 | 有真实解释，但“普通阅读”与“书架阅读”的差别藏在次要小字中。 |
| **Total** | | **26/40** | **可用且有特色，但信息架构与边界交互仍需明显加固** |

## Design Specificity Verdict

**有作者性，但高峰流程有割裂感。** 书架、缝线、车站读数、书型卡片和页码进度都属于这个产品；但全屏专注和结束录入改用炭黑、蓝、粉和大圆按钮，像另一款专注 App。

确定性检测对 5 个阅读相关文件返回 `[]`，即 0 条规则命中。手机实测在 390×844 与 320×568 都无水平溢出，主要触控目标至少 44px，控制台无警告或错误。可见的不足主要属于高阶 UX 与可访问性，不是机械式 CSS 缺陷。

浏览器只读接口无法注入检测脚本，因此没有可靠的用户可见 overlay；退而使用了 DOM、两个手机视口截图、尺寸测量和控制台日志。

## Overall Impression

阅读板块的核心逻辑已经可信，也比通用时间记录器更有产品个性。最大机会不是继续加数据卡，而是把“书架”与“某本书的详情/分析”拆成两个清晰层级，同时允许真实的重读与跳页。

## What's Working

1. **主阅读页真正属于 Time Depot。** 深绿帆布、原坯棉、窄体读数、书型表面和页码进度形成了明确世界观。
2. **关键状态考虑得很细。** 计时数字不抖动，暂停/结束在拇指热区，未完成页码录入可持久恢复，删除会说明数据影响。
3. **文案真实而具体。** 普通阅读与书籍阅读的边界、估算条件、重复书籍与删除后果都有明确说明。

## Priority Issues

### [P1] 无法如实记录重读或往前翻

**Why it matters:** 结束页面把开始页锁为历史最高页+1，并拒绝更小的结束页。读到 100 页后重读 40–55 页时，用户只能伪造数据。

**Fix:** 结束时同时显示可编辑的开始页与结束页，开始页默认为上次+1，但允许较早页段；整书进度仍以历史最高结束页计算。

**Suggested command:** `$impeccable harden`

### [P1] 选书与选书后的反馈距离太远

**Why it matters:** 点卡片上半部会悄悄选中一本书，但卡片没有选中样式、`aria-pressed` 或“查看数据”文案；详情在所有正在阅读和已读完书籍之后。

**Fix:** 给选中卡片明确状态，将详情放在该卡片紧后，或进入独立的书籍详情页/底部面板。

**Suggested command:** `$impeccable layout`

### [P1] 弹层焦点和键盘控制不完整

**Why it matters:** 记录管理弹层没有完整的背景 `inert`、焦点圈定、Escape 退出与关闭后焦点恢复；子级删除确认的 dialog 语义也不完整。

**Fix:** 建立共享 Dialog primitive，统一首焦点、焦点陷阱、Escape、背景 inert 和触发器恢复。管理折叠按钮补 `aria-expanded` 与 `aria-controls`。

**Suggested command:** `$impeccable audit`

### [P2] 专注与结束界面放弃了既有视觉系统

**Why it matters:** 用户在最高注意力时刻突然进入另一款蓝粉深色 App，削弱连续感与信任。

**Fix:** 保留沉浸式全屏，但使用车站深绿、铬黄信号、原坯棉数据槽和现有 10/14px 形状规则。

**Suggested command:** `$impeccable polish`

### [P2] “本书已读完”取消勾选后仍可能保存为完读

**Why it matters:** 勾选会把结束页填成总页数，取消勾选却不恢复之前输入，用户以为已纠正，数据仍会标记完读。

**Fix:** 勾选前保存旧结束页，取消时恢复；或明确告知页码已被修改。

**Suggested command:** `$impeccable harden`

## Persona Red Flags

**手机随手记录用户:** 从可见书籍开始很快；但书籍越多，分析与管理越深，多个同等重量的“开始阅读”也会拉高扫描成本。

**首次用户:** 卡片上半部是无名的“选中数据”动作，下半部才是“开始阅读”；分析区又有第二个书籍下拉选择，易令人误解。第一次阅读前就出现四组分析也偏重。

**长期阅读者:** 已读书长列表、无搜索/过滤、不支持重读旧页，都会随使用时间持续放大。图表的 `title` 提示在触摸屏上也不是可靠交互。

## Minor Observations

- 书本使用 `📖` emoji，会随平台变化，与已有图标系统不统一。
- `ProgressRing` 的 `aria-label` 放在普通 `div` 上，缺少明确语义角色。
- 图表有 `role="img"` 和名称，但名称未概括关键结论。
- 全屏按钮的 `active:scale` 与“交互不位移”的设计承诺冲突。
- “删除计时”在结束页头部太显眼，与保存主任务竞争。
- 总页数编辑长期暴露在主数据区，但它其实是低频管理操作。

## Questions to Consider

- 点一本书后，是否应进入紧凑的“书籍详情”，而不是让书架和分析在一条长页里竞争？
- “阅读进度”是否只等于最高页码，还是需要正式支持重读、跳读和多遍阅读？
- 新用户真的需要立即看到四组分析吗，还是应该在产生数据后逐步展开？
