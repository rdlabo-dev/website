---
title: "依赖项兼容性"
sourceRevision: b18e1e46aeb5325de38ff858ab7d1e6453f8066f2e63d5c8413ea72a57c59cae
---

支持的版本由各个包的清单文件定义。TypeScript SDK 固定了 AI SDK 提供商接口和 MCP 服务器的版本。其可选的 OpenAI 对等依赖接受 `^4.0.141` 范围内的版本。Python SDK 固定了 Pydantic 和可选的 MCP SDK 的版本。

执行 `npm run setup` 后，运行 `npm run test:packages` 即可测试 CI 使用的版本。再运行 `npm run test:packages -- --updates`，即可使用同一主版本内的候选升级版本，对安装后的包重新运行整套测试。第二条命令会在一个临时项目中通过 npm 和 uv 覆盖依赖版本，并打印最终解析出的版本。两次运行都需要在安装时访问包注册表。测试使用离线模拟的模型响应。

## 运行环境覆盖范围

请使用 Node.js 24 检查安装后的 TypeScript 包。NestJS 示例也能在 Node.js 26 和 PostgreSQL 环境中运行。该示例只验证了这个环境下的一种集成方式，不能据此确定 Node.js 的最低版本要求，也不能推断所有浏览器或边缘运行环境都经过了测试。

已发布的 Python 稳定 ABI wheel 包需要 CPython 3.12 或更高版本。[wheel 工作流](../.github/workflows/wheels.yml)使用 3.12 构建，在 3.15 上执行检查，并在 3.14 上验证已发布包的安装。wheel 包的目标平台包括使用 glibc 2.17 或更高版本的 Linux（x86-64 和 arm64）、macOS 11 或更高版本（arm64）以及 Windows（x64）。这些是打包的目标平台。CI 使用特定的主机镜像，并未测试所有操作系统或解释器版本。

## 2026 年 12 月 26 日的本地检查

这组候选版本在 macOS arm64 上使用 Node 24.17.0 和 Python 3.12.16，通过了安装后的整套包测试。测试涵盖类型检查、27 个共用用例、每种语言各 50 个 API 用例，以及 MCP 和跨语言线程恢复。

| 依赖项 | 基准版本 | 候选版本 |
| --- | --- | --- |
| AI SDK | 7.1.15 | 7.1.20 |
| AI SDK 提供商 | 4.0.43 | 4.0.43 |
| OpenAI 适配器 | 4.0.141 | 4.0.144 |
| Google 适配器 | 4.0.146 | 4.0.149 |
| Anthropic 适配器 | 4.0.125 | 4.0.128 |
| MCP TypeScript 客户端和服务器 | 2.5.0 | 2.6.0 |
| MCP Python | 2.4.0 | 2.4.1 |
| Pydantic | 2.14.4 | 2.14.4 |

此项检查只验证了一组解析出的依赖版本组合。测试通过不会改变已发布的依赖版本要求。更新固定版本前，请逐一审查各项依赖的变更。
