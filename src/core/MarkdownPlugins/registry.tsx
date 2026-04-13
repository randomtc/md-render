import type { ReactNode } from 'react'

// ── 插件类型定义 ─────────────────────────────────

export interface CodePluginRenderProps<TData> {
  data: TData | null
  raw: string
  isClosed: boolean
}

/**
 * 利用 bivarianceHack 使 render 函数在协变/逆变场景下兼容，
 * 避免泛型组件赋值时的严格函数类型检查报错。
 */
export type CodePluginRenderer<TData> = {
  bivarianceHack(props: CodePluginRenderProps<TData>): ReactNode
}['bivarianceHack']

export interface CodePlugin<TData = unknown> {
  /** 插件名，需与 Markdown 代码块的语言名一致 */
  name: string
  render: CodePluginRenderer<TData>
}

/**
 * 统一解析插件代码块中的标准数据格式：`data:<JSON>`
 * - 未出现 `data:` 或 JSON 非法时返回 null
 * - 仅支持标准 JSON，不执行任意 JS 表达式
 */
export function resolvePluginData<TData>(raw: string): TData | null {
  const marker = 'data:'
  const markerIndex = raw.indexOf(marker)
  if (markerIndex < 0) return null

  const jsonText = raw.slice(markerIndex + marker.length).trim()
  if (!jsonText) return null

  try {
    return JSON.parse(jsonText) as TData
  } catch {
    return null
  }
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * 判断指定语言的 fenced code block 是否已经闭合：
 * - 找到最后一个 ```<language> 开始标记
 * - 在其后查找是否存在结束标记 ```
 */
export function isNamedCodeBlockClosed(markdown: string, language: string): boolean {
  const normalizedMarkdown = markdown.replace(/\r\n/g, '\n')
  const escapedLanguage = escapeRegExp(language)
  const openFenceRe = new RegExp(`(?:^|\\n)\\s*\`\`\`${escapedLanguage}(?=\\s|\\n|$)[^\\n]*\\n`, 'g')

  let lastOpenFenceEndIndex = -1
  let match: RegExpExecArray | null
  while ((match = openFenceRe.exec(normalizedMarkdown)) !== null) {
    lastOpenFenceEndIndex = match.index + match[0].length
  }

  if (lastOpenFenceEndIndex < 0) return false

  const trailingContent = normalizedMarkdown.slice(lastOpenFenceEndIndex)
  return /(?:^|\n)\s*```(?=\s*(?:\n|$))/.test(trailingContent)
}

/**
 * 判断当前代码片段是否为已闭合 fenced code block。
 * - 若不存在 ``` 标记，视为已闭合（通常是 markdown 解析后的纯代码内容）
 * - 若存在 ``` 标记，则要求 fence 数量为偶数
 */
export function isCodeBlockClosed(raw: string): boolean {
  const normalized = raw.replace(/\r\n/g, '\n')
  const fenceMatches = normalized.match(/(?:^|\n)\s*```[^\n]*/g)

  if (!fenceMatches || fenceMatches.length === 0) {
    return true
  }

  return fenceMatches.length % 2 === 0
}

// ── 插件注册表 ───────────────────────────────────

interface CodeBlockProps {
  className?: string
  children?: unknown
}

interface PluginCodeBlockOptions {
  markdown?: string
}

const LANGUAGE_RE = /language-([\w-]+)/

/** 全局插件注册表：key = 代码块语言名（即插件名） */
const registry = new Map<string, CodePlugin>()

/** 注册单个插件到全局注册表 */
function registerPlugin(plugin: CodePlugin) {
  registry.set(plugin.name, plugin)
}

/** 批量注册插件 */
function registerPlugins(plugins: readonly CodePlugin[]) {
  plugins.forEach(registerPlugin)
}

/** 根据 `<code>` 的 className 查找已注册插件 */
function resolvePlugin(className?: string): CodePlugin | undefined {
  const language = resolveLanguage(className)
  if (!language) return undefined
  return registry.get(language)
}

function resolveLanguage(className?: string): string | undefined {
  return className?.match(LANGUAGE_RE)?.[1]
}

// ── 代码块渲染适配器 ─────────────────────────────

/**
 * 将 `<code>` 的 children 统一转为 string。
 * Markdown 渲染器可能传入 string、string[] 或其他类型。
 */
function normalizeCodeBlockContent(children: unknown): string {
  if (typeof children === 'string') return children

  if (Array.isArray(children)) {
    return children.map(child => (typeof child === 'string' ? child : String(child ?? ''))).join('')
  }

  return String(children ?? '')
}

/**
 * 替换 XMarkdown 默认 `<code>` 渲染的适配器组件。
 * 如果代码块语言名命中已注册插件，则交给插件渲染；否则按普通 `<code>` 渲染。
 */
function PluginCodeBlock({ className, children }: CodeBlockProps, options?: PluginCodeBlockOptions) {
  const rawCode = normalizeCodeBlockContent(children)
  const plugin = resolvePlugin(className)
  const language = resolveLanguage(className)

  if (!plugin) {
    return <code className={className}>{rawCode}</code>
  }

  const data = resolvePluginData(rawCode)
  const isClosed =
    options?.markdown && language
      ? isNamedCodeBlockClosed(options.markdown, language)
      : isCodeBlockClosed(rawCode)
  const PluginRenderer = plugin.render

  return (
    <PluginRenderer
      data={data}
      raw={rawCode}
      isClosed={isClosed}
    />
  )
}



export { registerPlugins, PluginCodeBlock }
