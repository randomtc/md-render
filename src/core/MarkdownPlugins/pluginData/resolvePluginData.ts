export interface ResolvePluginDataOptions {
  allowPartial?: boolean
}

export interface ResolvedPluginDataResult<TData> {
  rawDataText: string | null
  completedData: TData | null
  isDataComplete: boolean
}

function tryParseJson<TData>(jsonText: string): TData | null {
  try {
    return JSON.parse(jsonText) as TData
  } catch {
    return null
  }
}

function minimallyCompleteJson(jsonText: string): string {
  let completed = jsonText.trimEnd()
  if (!completed) return completed

  let inString = false
  let isEscaped = false
  const stack: string[] = []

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
  const lastChar = trimmed.at(-1)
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

  return completed.replace(/,\s*([}\]])/g, '$1')
}

function stripTrailingFence(text: string): string {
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
        return input.slice(0, i + 1)
      }
    }
  }

  return null
}

/**
 * 统一解析插件代码块中的标准数据格式：`data:<JSON>`
 * - 未出现 `data:` 或 JSON 非法时返回 null
 * - 仅支持标准 JSON，不执行任意 JS 表达式
 */
export function resolvePluginData<TData>(raw: string, options?: ResolvePluginDataOptions): TData | null {
  const resolved = resolvePluginDataResult<TData>(raw)
  if (resolved.rawDataText === null || resolved.rawDataText.length === 0) return null
  if (resolved.isDataComplete) return resolved.completedData
  if (!options?.allowPartial) return null
  return resolved.completedData
}

export function resolvePluginRawData<TData>(raw: string): TData | null {
  return resolvePluginDataResult<TData>(raw).completedData
}

export function resolvePluginDataResult<TData>(raw: string): ResolvedPluginDataResult<TData> {
  const marker = 'data:'
  const markerIndex = raw.indexOf(marker)
  if (markerIndex < 0) {
    return {
      rawDataText: null,
      completedData: null,
      isDataComplete: false,
    }
  }

  const rawDataText = stripTrailingFence(raw.slice(markerIndex + marker.length))
  if (!rawDataText) {
    return {
      rawDataText,
      completedData: null,
      isDataComplete: false,
    }
  }

  const completeJsonText = extractCompleteJsonBoundary(rawDataText) ?? rawDataText
  const strictData = tryParseJson<TData>(completeJsonText)
  if (strictData !== null) {
    return {
      rawDataText,
      completedData: strictData,
      isDataComplete: true,
    }
  }

  const minimallyCompletedJson = minimallyCompleteJson(completeJsonText)
  return {
    rawDataText,
    completedData: tryParseJson<TData>(minimallyCompletedJson),
    isDataComplete: false,
  }
}
