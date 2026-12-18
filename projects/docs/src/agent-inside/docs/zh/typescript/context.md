---
title: "历史记录与近期消息"
sourceRevision: 0dbd96761a6d606b382b7a4b9c6ea720131f248e67bc5c8e81577a9e05aef699
---

要回答“为什么昨天说是 12，今天却说是 14？”，必须拿到两次查询的结果和日期。重新查询只能得到今天的数字，而最近一页聊天记录可能只谈到配送。

| 视图 | 默认行为 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history` | 每条消息只能包含一个条目。对于超过512个Unicode编码点的长文本，其开头和结尾部分仍然会被保留下来。结构化的观察结果则会被持续保留下来。 |
| `state.pending` | 在通过检查点之后，但在最近的时间窗口之前，所接收到的原始消息。 |
| `state.recent` | 最后六条逐字记录，包括确认和恢复阶段的消息。 |
| `state.checkpoint` | 对之前的各种回应以及最后得到的回复进行了总结。 |
| 模型输入 | 请恢复原始的文字内容，选择最近的记录以及有日期的观测数据，然后将这些记录合并起来，确保总大小不超过16 KiB。 |

将 `recentCount` 设置为指定在 `state.recent` 中保留多少条消息。这一设置还会影响模型所看到的近期信息的内容。当 `recentCount: 0` 被设置为空时，模型仍然可以接收待处理的消息、摘要以及相关的过往信息。如果你需要在一个没有先前背景信息的对话中开始新的对话，可以启用这一功能。

默认情况下，[压缩](../../sdk/typescript/core/src/context/compaction.ts)会保留最新的三个轮次的内容，不将其包含在摘要中。压缩操作会在六个较旧的轮次或4 KiB的已序列化旧文本时开始，以先发生的为准。要更改这些阈值，可以在`createAgent`或`replies.compaction`中设置`compaction`，以适用于存储的对话和线程。

```ts
const agent = createAgent({
  model,
  tools,
  compaction: { turns: 12, bytes: 8192 },
});
```

两个字段都是可选的正整数。省略的字段保留默认值。若历史记录由客户端管理，请在规划批次的 `transcriptFormat` 或 `openTranscript` 上设置相同选项。修正内容与原始问题一并计数。字节数包含 UTF-8 JSON 字符串编码和每个条目的一个分隔符。更改这些阈值不会影响近期消息窗口和单次请求的批次限制。

常规模型会将一批最多八个条目合并到上一个检查点。如果单个轮次超过批次大小，运行时会按 Unicode 码点边界拆分。每个片段都需要单独生成，并由 Jev 对照原文审核。只有所有片段都通过后才推进检查点。判定缺失或未通过时保留上一个检查点。下次请求将从同一边界继续。请持久化完整状态，仅靠精简索引无法重建原文。仍可读取缺少 `pending` 的旧版状态，但恢复先前丢弃的文本需要原始对话记录。

### 分离客户端与服务器

对于已经能够保存对话状态的服务器来说，需要在代理端配置`storage.conversations`。当客户端拥有加密后的对话记录时，可以从`@agent-inside/core/context`中导入`openTranscript`。在运行时，该条目不会加载AI SDK或Zod。详情请参阅[根据入口点来指定所需的对等节点](api.md#compatibility-before-10)。

按时间顺序列出被授权的行。每行包含`id`和`speaker`（也可以是`user`或`assistant`）。回复中可能包含`replyTo`，同时还会保存`checkpoint`。只显示模型可以查看的那些字段。

带有 `replyTo` 的回复通过 ID 匹配较早的问题。若省略，则回复属于最近的问题。对话交错进行时请显式指定 ID。近期窗口会将同一问题的多条回复合并计数，但每条回复仍保留自己的 ID，以便去重和恢复。`dialogueRows(rows)` 将回复和问题分组以便重放。压缩遵循回复顺序，因此迟到的修正仍位于已保存的检查点之后。分页客户端可用 `hasCheckpointBoundary(rows)` 检查所引用的轮次和携带检查点的回复是否都已加载。如果之后的任何回复引用了缺失的问题，请继续加载更早的页面。只要还有页面未加载且此检查为假，就传入 `canCompact: false`。即使已加载全部页面，检查点之后若仍有显式引用的问题缺失，压缩也会继续暂停。须先从源归档中还原缺失的问题或修复失效引用，再推进检查点。

```ts
import { hasCheckpointBoundary, openTranscript } from '@agent-inside/core/context';

const transcript = openTranscript(rows, {
  canCompact: allEarlierPagesLoaded || hasCheckpointBoundary(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

请保存被退回的检查点信息。对于后续的UI操作，请再次发送`transcript.memory`。被拒绝或缺失的检查点会恢复未压缩的轮次信息。只有匹配的检查点才能推动批次的继续处理。在HTTP边界处对Zod进行验证时，`memorySchemas({ maxIdLength, maxTextLength })`会从`@agent-inside/core/context/schema`中返回检查点以及内存模式信息。这些信息会清除客户端提供的`constraints`信息。当从自己的数据库加载检查点时，请使用同一模块中的`storedCheckpoint.safeParse(value)`，以保留原始的语句信息。在使用摘要信息之前，请确保`through`与授权后的记录中的信息相匹配。如果验证失败，则需要从原始消息中重新构建数据。完整的线程快照已经实现了这种验证功能。如果提供了批次ID，那么这些ID必须与轮次数一致，并且必须以`through`作为结尾。

使用 `packWithMemory` 和 `@agent-inside/core/context` 来准备一个 JSON 请求。

```ts
const request = packWithMemory(
  { messages, controls },
  {
    maxBytes: 65536,
    memory,
    visible: visibleReplyIds,
    trimTail: 'controls',
  },
);
```

运行时会为检查点预留空间，只从数组的末尾删除所选的数组元素，然后将剩余的数据放入剩余的UTF-8字节中。请确保提供的ID与已保存的对话内容中的ID一致，以避免重复。如果批量数据过大，则会被放入待处理队列中。缺失的数据会被标记为异常。如果某些必填字段无法放入剩余的空间，则会引发错误`RangeError`。可以将原始记录保留下来，以备后续使用。对于自定义布局，`memoryReserveBytes`和`fitMemory`仍然可以使用。

生成和审查过程中，那些不在活动窗口内的、未压缩的对话内容会被视为不可信的“背景信息”。默认情况下，这些额外的对话内容可以拥有三倍的对话数据容量。餐厅应用程序在打包了屏幕控制信息、当前对话内容以及检查点更新之后，会保留64 KiB的存储空间。当积压的数据超过这个空间时，运行时系统会标记这些不完整的内容，并保留最新的完整对话内容。只有经过审核的摘要才能继续推进流程。原始的文字记录则会被保留下来，以便用于引用。不过，摘要本身无法授权对原始数据的写入或替换。

历史记录按顺序使用最近的完整问答。默认情况下，仅改变问题的措辞不会跨越缺口引入较早的指令。包裹编号等精确标识符可能位于该窗口之外。明确有此需求时，可提供带 `activeBudget` 和 `searchable` 的 AI SDK `recall` 策略，或在 `transcriptFormat` 上设置 `searchable` 或 `subjects`。[关键词匹配](../../sdk/typescript/core/src/context/recall.ts) 可能选中措辞相似但无关的轮次。只投影获授权的文本。[最终组装](../../sdk/typescript/core/src/context/history.ts) 会整体保留或丢弃该归档组。字节限制针对历史记录封装，不包括系统指令、模式、本轮反馈和输出。

对于固定的对话`@agent-inside/core/structured`，将`encryptedConversation({ scope, key, load, save })`作为对话存储的存储方式。使用AES-GCM加密密钥以及唯一的授权对话范围。加载密文字节（或省略该步骤），然后保存这些字节。主机负责管理密钥和访问权限。结构化存储方式使得观察结果能够与最近的消息分开存储，最新的消息会优先被存储，以符合证据存储的约束条件。只返回适合存储以及后续模型调用的信息。

对于现有的客户资料，`transcriptFormat`来自`@agent-inside/core/context`，它将角色和事件前缀与历史策略关联起来。每次提交授权信息时，都需要将相关信息传递给`openTurn`。如果需要重新提交，则请将保存的问题以`saved`的形式呈现。只有在保存了问题之后，才可以在用户界面上进行提交操作。在`facts`中，应使用对模型安全的回复方式，并允许使用允许的证据。

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
const checkpoint = turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

请保留所接受的检查点以及相应的回复信息。在用户交互之后，`turn.event(tag, detail)`会接受所配置的事件前缀。只有同一范围内的后续事件才会通过`previous`被保留下来。当账户发生变更时，需要重新设置该检查点。经过筛选后的选择会跳过全局内存的保留。[公开的记录示例](../../examples/typescript/screen.mjs)中介绍了如何附加业务日期和SKU信息。

## 步骤间的限制

托管助手和结构化助手默认允许每次模型输入包含 16 KiB 的实时工具结果。如果所有输出都是游标分页结果，托管助手默认允许三页，每页 8 KiB，共 24 KiB。可设置 `maxToolOutputBytes` 进行调整（最小值 128）。运行时按 UTF-8 JSON 字节数计量，优先保留最近的完整结果。工具参数、消息封装和省略通知不占此额度。如果成功结果被省略，生成和审核阶段看到的是 `{ completed: true, outputOmitted: true, originalBytes }`。错误详情会替换为 `tool_error_details_omitted`。结构化的 `fromEvidence` 草稿需要完整的事实依据。如果超出上限，运行时会跳过该草稿，并在提供了回退方案时使用它。若回答依赖这些事实，请返回聚合结果或一页记录。本地结果和保留策略不变。

对于已知的模型大小，可以选择将`modelInputBytes`设置为某种映射关系，例如`{ 'small-model': 32768, 'large-model': 131072 }`。每一轮迭代都会检查所选模型的序列化消息，包括系统指令。在设定这些字节上限时，还需要为工具模式、提供者框架以及输出内容留出空间。这些设定并不用于计算token 数量。未公开的模型则没有额外的上限限制。只有那些尚未处理的旧请求才能被删除。检查点以及当前请求仍然保持不变。如果只有某些消息超过了上限，那么请求会在推理过程开始之前就停止了。

### 单轮内恢复

经过管理或结构化的重试机制，可以在`maxSteps`时间内重试一次生成操作，同时还能使用剩余的令牌资源。该机制使用相同的模型，且不会重复调用工具处理程序。重试次数会被计入总使用次数；当提供由提供者执行的SDK种工具时，此机制会被禁用。如果报告了上下文溢出的情况，则需要使用更简短的提示语，并取消可选的积压任务。临时故障则会导致短暂的延迟。如果超过一定的速率限制，则需要明确设置重试延迟时间。如果延迟超过一秒、出现认证错误、请求无效或发生未知故障，则恢复操作将停止。取消操作会中断重试过程。关于失败尝试的详细信息会保存在`usage.calls`中，而标准化的原因则保存在`failure`中。如果没有报告任何费用情况，那么相关费用仍然未知。

请使用 `limits.maxTokens` 与 `createAgent` 或 `run` 一起使用。如果需要自定义回复计划，则可以使用 `replies.maxTurnTokens`。当数值达到或超过某个阈值时，系统将停止进一步进行推理或执行本地操作。而“零”则会使该操作无效。已经批准的最终答案仍然可以被返回。请查看 Agent 中的 `turn.finishReason === 'budget_exceeded'` 信息。结构化的结果会显示 `usage.budgetStopped`。正在进行的请求可能会超过阈值，但所报告的完整使用量仍然会被计入总用量中。请将提供商的输出限制与账户配额分开处理。

### 接受条件与缺失数据

当请求超过所配置的模型输入限制时，运行时会先按顺序缩小已注册的工具结果。在投影过程中，可以保留标量数值，同时将详细信息标记为“省略”。如果需要，运行时会删除那些有间隙的旧对话对，然后将剩余的工具详细信息转换为“完成通知”。如果受保护的输入仍然无法容纳更多的数据，那么该过程就会停止。

在对存储的对话进行摘要审查时，Jev还会选择那些表达约束或修正内容的原始用户语句。这些语句会被按时间顺序保存在检查点中，与摘要一起保存。模型无法提供替代文本。较新的修正内容会优先被考虑。运行时会保留最近八条不同的语句，每条语句最多包含1,024个UTF-16编码单位。较长的、较旧的语句则依赖于所审查的摘要。选择方式由审查者决定。应用程序策略中应保留必要的规则，而具体的ID则保存在私有引用中。由客户端生成的转录文本中，没有可信的说话者边界，因此仍然遵循现有的摘要审查方式。转录辅助工具只接受字节和字符的阈值处理。

在运行期间，会比较压缩前后被转义的历史消息的UTF-8编码字节数据。使用本地分词器时，需要将`compaction.countTokens(message, model)`设置到存储的对话数据中。回调函数会接收到私有历史数据，这些数据需要保存在本地且保持同步。有效的正整数计数也必须有所减少。如果计数器无法使用，则会回到字节检查阶段。这里只测量历史数据部分。在最终压缩的跟踪记录中，可以查看`compaction`中的候选数据大小以及其是否被接受。运行时会记录被丢弃的工作量，每次请求都会尝试处理一批数据，同时保留被拒绝时的旧数据边界。如果存储的对话数据中的检查点目标缺失，那么数据的恢复就会受到阻碍，也无法自动进行替换。在重试之前，需要修复这些记录。在删除源记录时，还需要清除相关的摘要信息。

对于加密后的对话，将 `expiresAt` 设置为一个可信的绝对 Unix 毫秒级截止时间。该截止时间需要与密文保持同步。这个截止时间会约束整个记录。如果记录缺失或已经过期，那么就会返回 undefined。如果记录发生损坏，那么加载操作就会失败。这个固定的对话适配器不处理与操作相关的声明。确保那些未解决的写入操作永远不会过期。

## 衡量已保存的历史记录

在仓库的根目录下运行 `npm run eval:history`。离线测试工具会在样本之间重新启动代理程序，并检查最旧的库存数据、消息数量以及检查点信息。每次读取时，都会有一个固定的1,000字节的字段。经过编码后的快照在40次迭代时为46,162字节，在100次迭代时则达到了115,093字节。在100次迭代之后，最近和待处理的消息中又出现了95字节的重复内容。这里所测量的只是重复的对话文本。重复的工具结果则属于不同的观察结果。解码的时间取决于具体的机器配置。

压缩边界模型需要输入数据。存储量仍然会随着保留的观测数据而增长。需要在存储方面制定合适的保留策略，同时保留那些尚未处理完毕的写入操作和审批记录。

## 使用游标分页的加密历史记录

每个获授权的最新记录片段都应使用一个来自 `@agent-inside/core/context` 的 `createTranscriptArchive<Row>(nextCursor)`。若作用域改变或新的记录片段与原片段不连续，请替换它。若片段有缺口，请传入第二个参数 `true`。每轮开始前调用 `await archive.extend(load)`。每次加载最多返回一页 `{ items, nextCursor }`，按从新到旧排列，无法读取的位置填入 `undefined`。归档最多加载两页，遇到缺口或重复游标即停止，请求失败时保留游标。将连续记录按时间正序传给 `archive.history(head)`，再对结果使用 `archive.canCompact(rows)`。归档与滚动分页应分开管理。

### 根据编号列表追问

对于已输入的请求，请将`createAgent`中的`request.transcript`设置为`format`。Core会一次性读取经过验证的输入内容，在`prepare(input, question)`之前会拒绝那些为空或缺失的最终用户消息，然后自动提供消息和相关的历史信息。从`prepare`中返回授权的工具上下文信息，同时忽略`message`和`history`。用户界面事件仍然保留在`question.events`中，不会改变回复的索引。默认情况下，观察字段会保留在模型对话之外。若需要包含经过验证的回复证据，请配置`evidence(row)`在`transcriptFormat`上。返回`{ data: { items }, subjects: items.map(item => item.name) }`或`undefined`。`question.mentionedSubjects`列表中包含了最近消息或之前对话中出现的唯一主题。这些匹配项仅作为路由提示之用。在采取行动之前，请再次检查访问权限和实时状态。

`inspect(request)`和`read(request)`都包含`userTexts`，这是一个以线序排列的、只读的用户消息数组，其中包含了重复的问题。在去除用户标签之后，原始文本仍然被保留下来。没有标签的消息也被视为用户文本。回复、用户界面事件以及相关元数据则不会包含在这个数组中。可以使用这个数组来匹配措辞，但绝不要用它来进行授权验证。

打包请求中的每个消息索引最多只能关联一条观察记录。请将同一索引的所有字段合并到一个对象中。投影前会拒绝重复的 `turn` 值，UI 事件也不例外。此时内置的对话记录读取器会通过请求代理返回 HTTP 400。

请在`transcriptFormat(...).inspect(request)`的结果上使用`history.replyAt(turn)`。如果缺少某个轮次的编号，那么就会选择之前被回复的内容，而不会触发其他UI事件。如果仍然没有明确的引用，那么就会返回`undefined`。在这种情况下，请寻求进一步的说明。

在读取实时数据之前，先对用户的选中的数据与原始列表进行比对，以确定其是否一致。

```ts
import { resolveChoices } from '@agent-inside/core/context';

const offers = [{ id: 'sizes', options: ['small', 'large'] }];
const selection = resolveChoices(
  offers,
  [{ key: 'sizes', numbers: [2] }],
  group => ({ key: group.id, items: group.options }),
);
```

结果包含带有所选项目的 `resolved` 分组以及按显示顺序排列的 `pending` 分组。位置无效或分组有歧义都会导致整次选择被拒绝。仅提供已授权的选项，并在执行操作前重新核实权限。

当查找功能支持后续操作时，可以使用`readSelection(fields, choiceSelections(groupFields, limits))`来自`@agent-inside/core/context/schema`。如果选择项为空，则指的是之前的回复内容。而单独的`readTurn`则用于重复某个特定的查找操作。当`readTurn`为空时，就可以更新相关字段或开始新的查找操作。对于带有编号的选择项，需要按照原来的顺序来选择。使用必填字段可以区分新的选择和重复的选择。

对于确切的名称来说，`matchChoices(keys, labels, key => lists.get(key))`从`@agent-inside/core/context`中得到了`resolveChoices`的位置信息。如果任何一组的标签缺失或不明确，那么就会得到未定义的结果。在提供列表之前，请先检查原始范围，如果无法明确确定某个标签的含义，那么请寻求进一步的说明。

## 应用契约

对于以数据库为支持的聊天功能，请使用从“root”节点中获得的`messageHistory`，并通过从“`/context/schema`”中获得的`storedCheckpoint`来验证可信的记录。在重新使用摘要之前，请确保该光标属于被授权的对话。

根据客户提供的历史数据，`/context`的公开出口情况如下：`transcriptFormat`、`createTranscriptArchive`、`openTranscript`、`createReplySession`、`textPage`，以及类型`Checkpoint`、`Transcript`、`TranscriptMessage`和`ReplyClaim`。至于包装和压缩算法方面，目前仍处于试验阶段。

在页面加载失败之后，`archive.retryable()`仍然为true。不过，同一个光标可以再次被尝试加载。如果是一个已知的永久性问题，那么就需要创建一个新的授权历史记录窗口了。

在加载页面之后，需要读取`archive.status()`个数据。如果整个归档文件中没有任何行数据，那就表示历史记录为空。而处于等待状态的归档文件则仍然包含一些较旧的页面数据。如果归档文件不完整，那么就会有一些不可读的行数据、无效的游标状态，或者加载过程失败。如果某个比较结果缺乏有效的数据支持，那么应该保留该数据，并通知模型进行处理。之后，`extend`会重新尝试处理那些失败的游标数据。当遇到授权失败的情况时，应立即停止处理。可以使用`canCompact(rows)`来单独检查可用的检查点边界。

### 更正与历史观察结果

AI SDK聊天路径会重复显示连续的后续对话内容。那些未被总结的对话则被存储在一个独立的记录中，这些记录按照时间顺序排列。经过审核的对话记录则代表了更旧的对话内容。一些记录可能比周围的对话内容更古老。如果某个记录存在遗漏或不准确之处，那么就需要进行修正。在依赖过去的记录之前，建议先寻求澄清或确认当前的记录内容。请参阅[离线历史记录示例](../../examples/typescript/history.mjs)中的说明。

[开发指南](../README.md)
