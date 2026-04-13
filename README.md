# Streaming Markdown Demo

这个 demo 已补齐为可直接运行的 Vite + React + TypeScript 项目，并支持一键发布到 GitHub Pages（仓库：`randomtc/md-render`）。

## 快速开始

```bash
npm install
npm run dev
```

本地启动后默认地址：

- `http://localhost:5173/md-render/`

## 一键部署到 GitHub Pages

```bash
npm run deploy
```

该命令会：

1. 先执行 `npm run build`
2. 再将 `dist` 目录发布到仓库的 `gh-pages` 分支

发布完成后，可在以下地址访问：

- `https://randomtc.github.io/md-render/`

> 注意：首次部署前，请先确保本地仓库已关联远程：`https://github.com/randomtc/md-render`

## 目录结构

```
demo/
├── main.tsx                                # React 挂载入口
├── index.html                              # Vite 页面模板
├── vite.config.ts                          # Vite 配置（含 GitHub Pages base）
├── package.json                            # 依赖与脚本（含 deploy）
├── index.page.tsx                          # 页面入口：插件注册、流式渲染
├── MarkdownPlugins/
│   ├── index.tsx                           # re-export 类型 + 注册 API
│   └── registry.tsx                        # 插件系统核心：类型、注册表、code 渲染适配器
├── CustomPlugins/
│   ├── index.tsx                           # re-export 所有自定义插件
│   ├── customFormPlugins.tsx               # customForm 插件实现
│   └── customCardPlugins.tsx               # customCard 插件实现
└── README.md
```

## 渲染链路

1. 注册插件并按需覆盖渐进开关 → `registerPlugins([customFormPlugin, customCardPlugin], { progressiveByPlugin: { customCard: false } })`
2. 创建 components 配置 → `createMarkdownCustomPluginsComponents({ ... })`
3. 流式文本持续传给 `XMarkdown`
4. `XMarkdown` 渲染代码块时，根据语言名分发给已注册插件

## 代码块插件约定

- 代码块语言名 = 插件名
- 代码块内容统一使用标准格式：`data:<JSON>`
- 数据解析由 `MarkdownPlugins/registry.tsx` 统一处理
- `render({ data, raw, isCodeBlockClosed, isDataComplete })` 由插件决定 loading 态和最终 UI
- 默认所有插件开启渐进渲染：流式阶段先渲染已完整的数据片段
- 可在注册阶段按插件覆盖：`progressiveByPlugin: { customCard: false }`
- 当某插件设置为 `false` 时，保留原逻辑：代码块闭合后再渲染 UI
- `isCodeBlockClosed` 始终表示真实闭合状态（与 progressive 开关无关）
- 当 `data:` 后 JSON 尚未完整但已有可识别字段时，核心会返回 partial data，且 `isDataComplete=false`

示例 Markdown：

````md
```customForm
data:[{"name":"John","age":16}]
```
````

## 编写一个新插件

一个插件只需 `name`、`render` 两个字段：

```tsx
import type { CodePlugin, CodePluginRenderProps } from "./MarkdownPlugins";

interface HelloData {
  text: string;
}

const helloPlugin: CodePlugin<HelloData> = {
  name: "hello",
  render({
    data,
    isDataComplete,
    isCodeBlockClosed,
  }: CodePluginRenderProps<HelloData>) {
    if (!isDataComplete || !isCodeBlockClosed) return <div>Loading...</div>;
    return <div>Hello: {data?.text}</div>;
  },
};
```

对应的 Markdown 输入：

````md
```hello
data:{"text":"Hello Plugin"}
```
````

然后在 `index.page.tsx` 中注册：

```tsx
registerPlugins([helloPlugin], {
  progressiveByPlugin: {
    hello: false,
  },
});
```

## SSE 输出格式

Web 端 SSE 解析逻辑在 `apps/web/hooks/utils/sse-client.ts`，逐行读取 `data:` 开头的行，每行必须是完整 JSON。

推荐格式：

```txt
data: {"type":"message","content":"# 标题\n"}
data: {"type":"message","content":"正文内容\n"}
```

代码块插件配合流式输出：

````txt
data: {"type":"message","content":"```customForm\n"}
data: {"type":"message","content":"data:[{\"name\":\"John\",\"age\":16}]\n"}
data: {"type":"message","content":"```\n"}
````
