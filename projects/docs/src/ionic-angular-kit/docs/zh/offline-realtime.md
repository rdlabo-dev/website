---
title: "离线与实时功能"
sourceRevision: "311e46b27e22e4b25c92874e38f9b6e753020bbad7bb65dc1b51e12a6f967758"
---
## 限定作用域的离线运行时

> **实验性功能：**整个 `@rdlabo/ionic-angular-kit/offline` 入口不在 Kit 的 SemVer 兼容性保证范围内。在稳定之前，次版本或补丁版本均可能对公开 API、持久化模式和同步行为做出不兼容变更。使用时请将 Kit 固定到确切版本，每次升级前阅读迁移指南。

`/offline` 入口点提供了一个针对用户和分区进行划分的本地副本机制、可靠的邮件存储机制、基于游标的增量数据提取功能、按聚合顺序进行的数据重放功能、乐观的修改策略，以及能够拦截特定请求的功能。

使用`mode: 'readCacheOnly'`来操作来自外部源或 HTTP 缓存的数据。在 iOS 和 Android 平台上，同步模式会利用加密过的`@capacitor-community/sqlite`进行数据同步；而在网页环境中，由于当前运行时没有跨标签页同步锁机制，因此这种同步方式会很快失效。

### 安装并提供运行时

为工具包的存储基础设施配置一次 Ionic Storage 即可。Web 端的读取缓存也会用它作为离线存储库。对需要同步的原生应用，Community SQLite 连接由应用管理并传给工具包。只有需要同步的 iOS 和 Android 应用才需执行下文的 SQLite 安装和原生同步步骤：

```sh
npm install @ionic/storage-angular @capacitor-community/sqlite@^8
npx cap sync
```

SQLite 插件的主版本必须与 Capacitor 的版本一致：在使用 Capacitor 7 时，应使用`@capacitor-community/sqlite@^7`版本；而在使用 Capacitor 8 时，则应使用`@^8`版本。

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { IonicStorageModule } from '@ionic/storage-angular';
import { kitAuthInterceptor } from '@rdlabo/ionic-angular-kit';
import { offlineInterceptor, provideOffline } from '@rdlabo/ionic-angular-kit/offline';

const sqliteConnection = new SQLiteConnection(CapacitorSQLite);

export const appConfig = {
  providers: [
    importProvidersFrom(IonicStorageModule.forRoot({ name: '__kit_storage' })),
    provideHttpClient(withInterceptors([offlineInterceptor, kitAuthInterceptor])),
    provideOffline({
      databaseName: 'product_offline',
      replicaSchema,
      sqliteConnection,
      createEncryptionKey: () => secureKeyStore.getOrCreateOfflineKey(),
      requestPolicies: [ProductReadPolicy],
      mutationPolicies: [ProductMutationPolicy],
      commandExecutor: ProductCommandExecutor,
      replicaPuller: ProductReplicaPuller,
      aggregateIntentProjector: ProductAggregateIntentProjector,
    }),
  ],
};
```

在 `kitAuthInterceptor` 之前注册 `offlineInterceptor`。产品适配器负责 URL 和 DTO 映射、副本模式、加密密钥存储、服务器拉取／命令协议以及乐观投影。Kit 负责持久化、会话隔离、FIFO 顺序、重试和状态协调。仅当明确需要原生数据库使用明文时才设置 `databaseEncryption: false`。默认启用加密，首次打开时需要 `createEncryptionKey`。

对于 `mode: 'readCacheOnly'`，省略写操作策略、命令执行器、副本拉取器和聚合意图投影器。Web 通过 Ionic Storage 支持这种只读缓存模式。在仓储实现能提供跨上下文锁之前，Web 会拒绝同步模式。

```ts
provideOffline({
  mode: 'readCacheOnly',
  databaseName: 'product_cache',
  databaseEncryption: false,
  replicaSchema,
  requestPolicies: [ProductReadPolicy],
});
```

网络读取缓存配置并不包含对 Community SQLite 的导入或传递功能。`databaseEncryption: false`这一设置是明确的，因为 SQLCipher 仅适用于本地仓库。

冷启动离线访问仅能恢复与非空认证提供者对象绑定的清单文件。远程工作的执行顺序如下：

1. 请准备好经过验证的远程连接会话。
2. 发布 `remote` 访问状态。
3. 恢复拉取、发件箱重放和实时操作。

`createOfflineAuthBridge()` 这个功能用于将当前认证机制与 `provideKitAuth()` 连接在一起。同时，该功能还保留了应用中所需的同意确认、错误提示以及凭证交换等功能。

```ts
import { provideKitAuth } from '@rdlabo/ionic-angular-kit';
import { createOfflineAuthBridge, isOfflineFallbackError } from '@rdlabo/ionic-angular-kit/offline';

provideKitAuth(() => ({
  authState: () => auth.state$,
  ...createOfflineAuthBridge({
    exchange: async (context) => exchangeCredential(context),
    currentAuthSubject: () => auth.currentSubject(),
    isUnavailableError: isOfflineFallbackError,
    availability: () => auth.authorityAvailable$,
  }),
  redirects,
}));
```

用户显式退出登录时，先清除 `KitAuthAccessService`，再等待离线会话清理完成。这样可以先让进行中操作的租约失效，然后再删除已持久化的用户数据。

### 读取请求的策略

一个`OfflineRequestPolicy`对象可以将匹配到的 GET 请求转换为`kind: 'read'`格式，同时还会返回一个`readLocal()`函数，以及一个可选的共享的`projectResponse()`函数。`readStrategy`参数用于控制如何处理这些请求：

| 策略        | 行为                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `network-first` | 默认情况下，会首先使用远程传输方式，如果远程传输出现故障或无法使用，则转而使用本地传输方式。                                   |
| `local-first`   | 同时启动本地与远程操作，先发出可用的本地响应，再发出远程重新验证的结果。                                      |
| `fastest-first` | 先发出最早返回且可用的响应。如果本地响应先到，之后会发出远程重新验证的结果；如果远程响应先到，则取消较慢的本地读取。 |
| `local-only`    | 永远不会启动 HTTP 传输过程。适用于那些无法在远程环境中存在的临时身份识别需求。                                                       |

`local-first`和`fastest-first`这两种策略可能会在两次触发时都产生结果。请继续通过重新验证来订阅 HTTP 观测值；在第一次触发后，`firstValueFrom()`和`take(1)`会停止数据传输。当 UI 状态需要区分完整的远程数据集合与空的本地数据集合时，可以使用`offlineReadEmission()`和`shouldCommitOfflineCollection()`方法来处理数据。

`projectResponse(response, source)` 适用于远程和本地两种情况。只有当 `source === 'remote'` 时，才会进行持久化存储。当投影器需要执行只读操作，并且必须等待副本的更新完成后，应设置 `serializeResponseProjection: true`。但如果投影器本身需要触发副本的更新操作，则不应启用此功能；此时应使用 `OfflineSyncService.runSerializedReplicaMutation()` 来处理读取/派生/写入操作。

### 持久化写操作与立即创建生成记录

这些 mutation 操作会生成一个乐观的 `HttpResponse` 对象；产品实现在返回该对象之前，需要先将相应的持久化意图信息加入队列。`enqueue()` 方法默认会生成一个 UUID。当产品代码需要将持久化意图与周围的工作进行关联时，或者需要立即发送新生成的身份信息时，就需要提供一个稳定的 `commandId`。Kit 能够保留这个 ID，即使在传输过程中发生重试的情况下也能保持其有效性。

如果前台发起的写入可能已经到达服务器，请将原始请求体放入队列，沿用原来的 `commandId`，并设置 `serverCommitUnknown: true`。如果服务器要求等待一段时间再重试，请将最早可重试的时刻作为 Unix 时间戳（毫秒）传给 `retryAt`。Kit 在同一事务中保存写入结果未知的标志、重试时间和乐观更新。

```ts
import type { OfflineGeneratedCommandLocator } from '@rdlabo/ionic-angular-kit/offline';

const commandId = crypto.randomUUID();
const localId = crypto.randomUUID();

await offlineSync.enqueue(
  {
    commandId,
    scopeId,
    aggregateType: 'photo',
    identity: { kind: 'generated', localId },
    operation: 'create',
    payload: createPayload,
  },
  { flush: false },
);

const locator = {
  scopeId,
  sourceKey: 'photo',
  localId,
} satisfies OfflineGeneratedCommandLocator;

const remoteId = await offlineSync.sendGeneratedCommandNow(commandId, locator);
```

第二个参数的类型是 `OfflineGeneratedCommandLocator`。`sendGeneratedCommandNow()` 仅处理新生成聚合的第一条待处理意图，且要求尚无已确认基线或远程 ID。它会跳过发送前通常执行的拉取步骤，在本地提交确认。获得已确认的远程 ID 后，还会在后台安排与服务器权威数据的拉取和协调。如果传输不可用或未生成已确认的 ID，则返回 `null`。当终止结果为 `blocked_auth`、`rejected` 或 `conflict` 时会抛出 `OfflineImmediateCommandRejectedError`。现有聚合和后续意图必须使用 `flush()`，以保留发送前拉取时的冲突检查。

命令负载必须能够无损地被转换为 JSON 格式。调用者所使用的命令 ID 必须包含 1 到 255 个字符，并且在应用/服务器的幂等性保留期内不得重复使用相同的 ID。系统仅能拒绝那些仍在本地保留的命令与已重复使用的命令发生冲突的情况；在本地命令被协调并删除之后，服务器仍然可以处理那些被重复使用的 ID，并对其进行去重处理。

### 仓储层的一致性边界

将 `OfflineSyncService` 作为业务数据变更的统一入口。需要读取、推导并写入数据时，请使用 `runSerializedReplicaMutation()`。其回调中只使用传入的存储库，并调用该存储库的 `transactReplica()` 完成写入。不要在回调中嵌套启动 `OfflineSyncService` 变更或另一个协调任务。将副本行、Outbox 命令、游标以及拉取待办状态的更改一并提交到该事务。

对于只读的多查询快照，可以使用`repository.runReadSnapshot()`方法来获取数据。所有数据的读取操作都应通过提供的读取接口来完成。切勿对仓库进行任何修改，也不得在该回调函数中再次调用`runReadSnapshot()`方法。直接调用`replaceCommand()`、`removeCommand()`、`putPullAttention()`和`removePullAttention()`等仓库方法已不再被推荐使用；应改用`transactReplica()`中的相应方法，如`putCommands`、`removeCommandIds`、`putPullAttentions`和`removePullAttentions`。

### 延迟加载需要身份验证的路由

当离线运行时和产品架构不能访问未认证的应用图形时，应使用`provideRouteScopedOffline()`方法。与根级别的`provideOffline()` API 不同，此路由级提供者会创建独立的 Kit 服务实例，并不会自动启动这些实例。这样，产品在打开 SQLite 或 IndexedDB 之前，就可以完成必要的重置操作。

```ts
import { inject } from '@angular/core';
import type { CanActivateFn, Routes } from '@angular/router';
import { OfflineRouteInitializerService, provideRouteScopedOffline } from '@rdlabo/ionic-angular-kit/offline';

const offlineReadyGuard: CanActivateFn = async () => {
  const offlineRouteInitializer = inject(OfflineRouteInitializerService);
  await recoverProductOwnedLocalReset();
  await offlineRouteInitializer.initialize();
  return true;
};

export const routes: Routes = [
  {
    path: '',
    providers: [provideRouteScopedOffline(options)],
    canActivate: [offlineReadyGuard],
    children: [
      {
        path: '',
        canActivate: [authorizedGuard],
        loadComponent: () => import('./authenticated.page').then((module) => module.AuthenticatedPage),
      },
    ],
  },
];
```

在授权过程中，如果依赖已初始化的离线桥接功能，建议使用父子路径边界。不要依赖同一`canActivate`数组中声明的守卫之间的顺序关系。

对于现有的根安装系统，仍然可以使用`provideOffline()`方法。更换提供程序是一种应用设计上的选择；采用新的 API 并不是必须的迁移步骤。

### 待需登录的内容可见后再执行远程操作

在路由作用域内，应用可以在激活过程中先只打开本地存储，等到首批有用内容渲染后再恢复拉取和 Outbox 传输。现有应用默认仍使用阻塞模式，只有同时启用下述两项设置才会改变该行为。

```ts
const offlineReadyGuard: CanActivateFn = async () => {
  await inject(OfflineRouteInitializerService).initialize({ remote: 'deferred' });
  return true;
};

createOfflineAuthBridge({
  exchange,
  currentAuthSubject,
  isUnavailableError,
  resumeMode: 'background',
  beforeRemoteResume: () => authenticatedContentReady.wait(),
});
```

守卫允许访问前，`activate` 仍会载入经过远程验证的身份并检查租约。推迟的只有 `resumeRemoteSession()`。如果路由需要完成首次拉取或 Outbox 重放后才能安全渲染，请保留 `resumeMode: 'blocking'`。就绪 Promise 应设定有限的等待时间并提供回退，以免不渲染主内容的深层链接让传输一直停滞。始终在同一就绪条件或回退条件满足后调用 `startRemoteRuntime()`，包括凭据交换回退到本地访问的情况。这样会启用网络发现，让离线启动的应用在网络恢复时立即恢复远程通信。请在授予本地访问权限后再启动回退计时器；若在本地初始化函数中启动，远程运行时可能在较慢的凭据交换尚未完成时意外启动。

## 实时连接

继承 `KitRealtimeConnection`，在子类中指定何时连接以及目标的 `{ url, protocols }`。Kit 负责在应用离开前台或网络不可用时暂停连接、按目标重连、指数退避、ping/pong 检测和自身消息回送标记，并通过 `reconnected$` 通知客户端重新同步。

可以使用`kitRealtimeProtocols()`函数在 WebSocket 子协议中传递认证信息以及固定的`KIT_REALTIME_CLIENT_ID`值，而无需通过 URL 参数进行传递。具备离线功能的认证客户端应设置为`requireRemoteAccess: true`；在这种情况下，无论是在`none`模式还是`local`模式下，WebSocket 连接都将保持关闭状态。

## 可释放的存储代际

如果不保留增量式本地数据迁移逻辑，可以显式采用 `OfflineStorageLifecycle`。它不会更改传输协议，也不会因一般错误而重置存储。产品必须通过 `discardPendingCommands: true` 显式同意丢弃整个已配置的副本、游标、本地快照以及尚未发送的 Outbox 数据。身份验证数据和无关的偏好设置不在清理范围内。重新填充数据需要网络连接。

应用启动时创建一个生命周期实例，并将同一实例作为 `storageLifecycle` 传给 `provideOffline` 或 `provideRouteScopedOffline`。等待 `prepare()` 完成后，再构造会打开数据库的业务服务。Kit 也通过该实例控制存储库何时可以初始化。收到 `reload-required` 后，请先显示产品的重置或更新界面，调用 `requestRebuildAfterBootstrap(waitUntilReady, location)`，等到冷启动后再打开存储库。`beforeCleanup` 钩子可在耗时的原生文件删除操作前确认 Live Update 已就绪。Kit 不依赖 Live Update 插件；提示和导航由应用提供。

轻量级入口 `@rdlabo/ionic-angular-kit/offline/storage-generation` 导出 `inspectOfflineStorageGeneration`，供启动守卫检查存储代次，无需提前加载离线运行时。代次值和标记键由产品定义。SeatKeep 保留 `OFFLINE_SCHEMA_VERSION:schemaHash` 作为标识，Winecode 保留代次 `4` 和原有的键。标记匹配时直接接受现有数据，无需删除数据或专为迁移执行重置。本地存储结构变化时，必须更新配置的代次；只有服务端契约不兼容时才应更改 `wireProtocol`。使用显式数字代次的产品须在本地存储结构变化时递增该数值。

原生目标仅列出与现有重置连接生命周期兼容的数据库；其他数据库或媒体文件由 `additionalCleanup` 负责。即使删除失败、完成标记写入失败或清理中断，待处理的重置仍会保留。只有在所有清理成功后才记录完成。没有目标数据库时，延迟模式可接管全新安装而无需重新加载。原有的手动重置与加密迁移 API 仍可使用，行为保持原样。

Web 平台需要在安全上下文中使用 Web Locks。所有参与协作的运行时为现有的 `offline:` 命名空间共用一个覆盖整个源的锁：准备和写入使用排他锁，读取使用共享锁。存储库会在持锁期间检查当前代次和重置版本。过期的运行时会在访问重建后的数据之前抛出 `OfflineStorageGenerationChangedError`，同一代次经过手动重置也适用。应用应重新加载该运行时。如果 Web Locks 不可用，操作会在删除任何数据之前失败，没有按标签页加锁的回退方案。现已发布且未使用此协议的旧客户端无法受到新库的锁保护，上线时需要替换或重新加载旧标签页。

验证命令：

- `npm test -- --project kit --include='../offline/src/lib/offline-storage-lifecycle.spec.ts'`
- `npm run test:storage-lifecycle:browser`（无头 Chromium，两个同源页面）

浏览器测试使用 Web Locks 和一个小型 localStorage 适配器运行实际的存储生命周期。存储库集成测试单独验证 KitStorageService 的接口边界，以及过期存储库的读写行为。
