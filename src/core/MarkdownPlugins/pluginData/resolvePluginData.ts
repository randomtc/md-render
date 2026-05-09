export interface ResolvedPluginDataResult<TData> {
  // 原始提取到的数据文本；未提取到时为 null。
  rawDataText: string | null

  // 对可能被截断的 JSON 做最小补全后的文本；无法补全时为 null。
  completedDataText: string | null

  // 将补全文本解析后的结构化数据；解析失败时为 null。
  completedData: TData | null

  // 当前数据是否已完整（可直接解析且不需要补全）。
  isDataComplete: boolean
}

function tryParseJson<TData>(jsonText: string): TData | null {
  try {
    return JSON.parse(jsonText) as TData
  } catch {
    // 解析失败统一返回 null，避免把异常传播到渲染链路。
    return null
  }
}

function minimallyCompleteJson(jsonText: string): string {
  // 针对流式场景下“截断中的 JSON”做最小补全，不做语义推断。
  let completed = jsonText.trimEnd()
  if (!completed) return completed

  let inString = false
  let isEscaped = false
  const stack: string[] = []

  // 一次扫描：跟踪字符串状态和括号/中括号配对。
  for (const char of completed) {
    if (inString) {
      if (isEscaped) {
        isEscaped = false
      } else if (char === '\\') {
        isEscaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      continue
    }

    if (char === '{' || char === '[') {
      stack.push(char)
      continue
    }

    if (char === '}' || char === ']') {
      const top = stack[stack.length - 1]
      if ((char === '}' && top === '{') || (char === ']' && top === '[')) {
        stack.pop()
      }
    }
  }

  if (inString) {
    completed += '"'
  }

  const trimmed = completed.trimEnd()
  const lastChar = trimmed.length > 0 ? trimmed[trimmed.length - 1] : undefined
  const topOpen = stack[stack.length - 1]

  // 缺值时做最小补全，避免直接返回非法 JSON。
  if (lastChar === ':') {
    completed += ' null'
  } else if (lastChar === ',' && topOpen === '[') {
    // 数组尾部逗号需要补一个最小值；对象尾部逗号后续会被移除。
    completed += ' null'
  }

  // 处理对象中 key 已闭合但未给值，例如：{"name" 或 {"a":1,"name"
  if (topOpen === '{' && /(?:^|[,{]\s*)"([^"\\]|\\.)*"\s*$/.test(completed.trimEnd())) {
    completed += ': null'
  }

  while (stack.length > 0) {
    const open = stack.pop()
    completed += open === '{' ? '}' : ']'
  }

  // 收尾：移除闭合符前多余逗号，避免 {"a":1,} 这类无效 JSON。
  return completed.replace(/,\s*([}\]])/g, '$1')
}

function stripTrailingFence(text: string): string {
  // 截掉 data 后面的 markdown 代码块结束围栏，避免污染 JSON 片段。
  const normalized = text.replace(/\r\n/g, '\n')
  const fenceIndex = normalized.search(/\n\s*```/)
  if (fenceIndex < 0) return text.trim()
  return normalized.slice(0, fenceIndex).trim()
}

function extractCompleteJsonBoundary(jsonText: string): string | null {
  const input = jsonText.trim()
  if (!input) return null

  const firstChar = input[0]
  if (firstChar !== '{' && firstChar !== '[') return null

  const stack: string[] = [firstChar]
  let inString = false
  let isEscaped = false

  // 从首字符之后扫描，找到首个“完整闭合”的 JSON 边界。
  for (let i = 1; i < input.length; i += 1) {
    const char = input[i]

    if (inString) {
      if (isEscaped) {
        isEscaped = false
      } else if (char === '\\') {
        isEscaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      continue
    }

    if (char === '{' || char === '[') {
      stack.push(char)
      continue
    }

    if (char === '}' || char === ']') {
      const top = stack[stack.length - 1]
      const isMatchingPair = (char === '}' && top === '{') || (char === ']' && top === '[')
      if (!isMatchingPair) return null

      stack.pop()
      if (stack.length === 0) {
        // 只截取第一个完整 JSON，忽略后续噪声字符。
        return input.slice(0, i + 1)
      }
    }
  }

  // 到末尾仍未闭合，说明当前是流式半包。
  return null
}

/**
 * 统一解析插件代码块中的标准数据格式：`data:<JSON>`
 * - 未出现 `data:` 或 JSON 非法时返回 null
 * - 仅支持标准 JSON，不执行任意 JS 表达式
 */
export function resolvePluginDataResult<TData>(raw: string): ResolvedPluginDataResult<TData> {
  const marker = 'data:'
  const markerIndex = raw.indexOf(marker)
  if (markerIndex < 0) {
    return {
      rawDataText: null,
      completedDataText: null,
      completedData: null,
      isDataComplete: false,
    }
  }

  const rawDataText = stripTrailingFence(raw.slice(markerIndex + marker.length))
  if (!rawDataText) {
    return {
      rawDataText,
      completedDataText: null,
      completedData: null,
      isDataComplete: false,
    }
  }

  // 优先尝试只取首个完整 JSON 片段，避免后缀噪声导致 strict parse 失败。
  const completeJsonText = extractCompleteJsonBoundary(rawDataText) ?? rawDataText
  const strictData = tryParseJson<TData>(completeJsonText)
  if (strictData !== null) {
    return {
      rawDataText,
      completedDataText: completeJsonText,
      completedData: strictData,
      isDataComplete: true,
    }
  }

  // strict 失败后再做最小补全，标记为非完整数据。
  const minimallyCompletedJson = minimallyCompleteJson(completeJsonText)
  return {
    rawDataText,
    completedDataText: minimallyCompletedJson,
    completedData: tryParseJson<TData>(minimallyCompletedJson),
    isDataComplete: false,
  }
}
