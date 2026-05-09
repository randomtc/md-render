# Streaming Markdown Render Demo

一个基于 `Vite + React + TypeScript` 的流式 Markdown 渲染示例，核心能力是：

- 基于 `@ant-design/x-markdown` 做实时流式渲染
- 通过代码块语言名分发自定义插件（如 `customForm`、`customCard`）
- 支持不完整 JSON 的最小补全与渐进展示
- 可直接部署到 GitHub Pages

## 快速开始

```bash
npm install
npm run dev
```

开发环境默认访问地址：

- `http://localhost:5173/`

## 脚本命令

- `npm run dev`：启动本地开发服务
- `npm run build`：TypeScript 构建并打包
- `npm run preview`：本地预览打包产物
- `npm run test`：运行 `vitest`
- `npm run deploy`：构建并发布 `dist` 到 `gh-pages`

## 部署到 GitHub Pages

```bash
npm run deploy
```

`vite.config.ts` 中已配置：仅在 build 时使用 `base: /md-render/`，本地开发仍为根路径。

部署完成后可访问：

- `https://randomtc.github.io/md-render/`

## 项目结构

```txt
.
├── src/
│   ├── main.tsx                                      # React 挂载入口
│   ├── index.tsx                                     # Demo 页面：流式控制 + XMarkdown 渲染
│   ├── core/
│   │   └── MarkdownPlugins/
│   │       ├── index.tsx                             # 对外导出插件 API / 类型
│   │       ├── registry.tsx                          # 插件注册表、代码块分发与闭合判断
│   │       └── pluginData/
│   │           ├── index.ts                          # pluginData 导出
│   │           └── resolvePluginData.ts              # data:<JSON> 解析与最小补全
│   └── components/
│       └── CustomPlugins/
│           ├── index.tsx                             # 自定义插件导出
│           ├── customFormPlugins.tsx                 # customForm 插件
│           └── customCardPlugins.tsx                 # customCard 插件
├── package.json
├── vite.config.ts
└── README.md
```

## 渲染链路

1. 在 `src/index.tsx` 中注册插件：`registerPlugins([customFormPlugin, customCardPlugin])`
2. 将 `PluginCodeBlock` 作为 `XMarkdown` 的 `components.code`
3. 流式文本逐步写入 `content`，并通过 `streaming.hasNextChunk` 告知是否仍在流式中
4. 命中已注册语言名时，`registry` 调用对应插件的 `render`
5. 插件按 `isClosed` 与 `isDataComplete` 决定 loading / partial / final UI

## 代码块插件协议

插件代码块约定为：

- 语言名必须与插件 `name` 一致（如 ` ```customForm `）
- 内容格式为 `data:<JSON>`
- 统一由 `resolvePluginDataResult` 解析

`CodePluginRenderProps<TData>` 字段：

- `rawDataText`：从 `data:` 后提取的原始文本
- `completedDataText`：最小补全后的 JSON 文本
- `completedData`：解析后的对象（可能为 partial）
- `isClosed`：代码块是否闭合
- `isDataComplete`：JSON 是否已完整可严格解析

## 自定义插件示例

```tsx
import type { CodePlugin, CodePluginRenderProps } from "./core/MarkdownPlugins";

interface HelloData {
  text?: string;
}

export const helloPlugin: CodePlugin<HelloData> = {
  name: "hello",
  render({
    completedData,
    isClosed,
    isDataComplete,
  }: CodePluginRenderProps<HelloData>) {
    if (!isClosed || !isDataComplete) return <div>Loading...</div>;
    return <div>Hello: {completedData?.text ?? "-"}</div>;
  },
};
```

Markdown 输入示例：

````md
```hello
data:{"text":"Hello Plugin"}
```
````

注册方式：

```tsx
registerPlugins([helloPlugin]);
```

## 流式输入建议（SSE）

如果上游是 SSE，建议每条 `data:` 行都为完整 JSON（由你的业务协议解析后，持续拼接到 Markdown 文本即可）。

示例：

````txt
data: {"type":"message","content":"# Title\n"}
data: {"type":"message","content":"```customCard\n"}
data: {"type":"message","content":"data:{\"title\":\"Hello\"}\n"}
data: {"type":"message","content":"```\n"}
````
