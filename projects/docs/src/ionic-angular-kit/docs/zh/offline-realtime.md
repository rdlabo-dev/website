---
title: "离线与实时功能"
sourceRevision: "5e84a48a22fa4c38f507893039a06f294e477df21d9fcd00ddec1537901d9115"
---
## 限定作用域的离线运行时

> **实验性功能：**整个 `@rdlabo/ionic-angular-kit/offline` 入口不在 Kit 的 SemVer 兼容性保证范围内。在稳定之前，次版本或补丁版本均可能对公开 API、持久化模式和同步行为做出不兼容变更。使用时请将 Kit 固定到确切版本，每次升级前阅读迁移指南。

`/offline` 入口点提供了一个针对用户和分区进行划分的本地副本机制、可靠的邮件存储机制、基于游标的增量数据提取功能、按聚合顺序进行的数据重放功能、乐观的修改策略，以及能够拦截特定请求的功能。

使用`mode: 'readCacheOnly'`来操作来自外部源或 HTTP 缓存的数据。在 iOS 和 Android 平台上，同步模式会利用加密过的`@capacitor-community/sqlite`进行数据同步；而在网页环境中，由于当前运行时没有跨标签页同步锁机制，因此这种同步方式会很快失效。

### 安装并提供运行时

该工具需要一次性配置 Ionic 存储功能，作为其存储基础设施的一部分。网页读取缓存功能也会使用此存储系统进行离线存储。对于支持同步功能的原生应用来说，还需要使用该工具所连接的 Community SQLite 数据库。不过，对于支持同步功能的 iOS 和 Android 应用来说，仅需要配置 SQLite 存储功能和原生同步功能即可。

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

将`OfflineSyncService`视为负责处理产品变更的组件。对于产品的读取、修改或写入操作，应使用`runSerializedReplicaMutation()`方法。在其回调函数中，仅使用所提供的存储库，并使用该存储库的`transactReplica()`方法来完成写入操作；不要启动任何嵌套的`OfflineSyncService`变更或其他协调任务。将复制行、输出箱中的命令、游标以及其他相关变更一起纳入同一事务中进行处理。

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

基于路由的应用只能打开激活路径上的本地资源，在首次获得有用的内容后才会继续进行数据传输。而现有的应用则仍然会保持阻塞状态，除非它们同时启用了上述两种设置。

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

子类`KitRealtimeConnection`负责提供连接意图以及 `{ url, protocols }` 相关配置。该子类支持前台处理机制、网络中断后的自动恢复、目标范围内的重新连接功能、指数式的延迟重试机制、ping/pong 检测功能、自回传标记功能，以及`reconnected$`类型的同步信号功能。

可以使用`kitRealtimeProtocols()`函数在 WebSocket 子协议中传递认证信息以及固定的`KIT_REALTIME_CLIENT_ID`值，而无需通过 URL 参数进行传递。具备离线功能的认证客户端应设置为`requireRemoteAccess: true`；在这种情况下，无论是在`none`模式还是`local`模式下，WebSocket 连接都将保持关闭状态。

## 可释放的存储代际

`OfflineStorageLifecycle`是一种替代方案，用于处理增量式本地数据迁移操作。它不会改变网络协议，也不会因一般错误而重置存储资源。相关产品必须设置为`discardPendingCommands: true`；这样，所有已配置的副本、游标、本地快照以及未发送出的数据都将可以被丢弃。认证信息及相关偏好设置则仍然保持在清理范围之外。重新生成数据则需要网络连接。

为启动过程创建一个生命周期实例，并将该实例作为`storageLifecycle`参数传递给`provideOffline`或`provideRouteScopedOffline`方法。在构建需要访问数据库的产品服务之前，需要先调用`prepare()`方法。Kit 还通过这个实例来初始化仓库操作。`reload-required`权限并不允许直接访问仓库：需要渲染产品的重置/更新界面，调用`requestRebuildAfterBootstrap(waitUntilReady, location)`方法，并且只有在冷重启之后才能恢复操作。`beforeCleanup`钩子可以在较慢的本地文件删除操作之前确认更新是否准备就绪。Kit 并不依赖于 Live Update 插件，也不负责提供产品相关的消息或导航功能。

轻量级的`@rdlabo/ionic-angular-kit/offline/storage-generation`模块提供了`inspectOfflineStorageGeneration`函数，用于在没有立即加载离线运行时环境的情况下进行启动检查。生成的值和标记键属于该产品的专有属性。SeatKeep 保留其`OFFLINE_SCHEMA_VERSION:schemaHash`标识；Winecode 则保留生成编号`4`以及现有的标记键。可以接受与现有标记匹配的更新，而无需删除数据或强制进行迁移操作。如果本地模式发生变化，必须相应地调整生成的数值；除非服务器协议本身发生了不兼容的变化，否则不得更改`wireProtocol`配置。如果希望保留明确的生成编号，那么当本地存储结构发生变化时，产品需要手动更新该编号。

原生目标仅列出与现有重置连接生命周期兼容的数据库；其他数据库或媒体文件由 `additionalCleanup` 负责。即使删除失败、完成标记写入失败或清理中断，待处理的重置仍会保留。只有在所有清理成功后才记录完成。没有目标数据库时，延迟模式可接管全新安装而无需重新加载。原有的手动重置与加密迁移 API 仍可使用，行为保持原样。

基于 Web 的目标环境需要使用 Web 锁来确保数据安全。所有协作的运行时都会使用一种适用于整个源域的锁机制来管理`offline:`命名空间：对数据的读写操作是独占式的，而生成和重置版本则会在锁的保护下进行。如果运行时出现故障，系统会抛出`OfflineStorageGenerationChangedError`异常，此时无法访问已重建的数据，包括经过手动重置后的数据。此时，需要重新加载该运行时环境。如果没有使用 Web 锁机制，那么在数据被删除之前，系统就会崩溃；此外，也没有任何不安全的替代方案来应对这种情况。那些尚未采用此协议的客户端无法被新库所支持；在推广过程中，需要重新加载旧的客户端环境。

验证命令：

- `npm test -- --project kit --include='../offline/src/lib/offline-storage-lifecycle.spec.ts'`
- `npm run test:storage-lifecycle:browser`（无界面版 Chromium 浏览器，两个来自同一域的页面）

浏览器测试会模拟实际的使用场景，包括使用 Web Locks 以及小型的 localStorage 适配器。而仓库集成测试则分别针对 KitStorageService 的功能进行验证，同时也会检查仓库数据读取/写入方面的问题。
