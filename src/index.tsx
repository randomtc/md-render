import XMarkdown from '@ant-design/x-markdown'
import { Button, theme } from 'antd'
import React, { useCallback, useMemo, useState } from 'react'
import '@ant-design/x-markdown/themes/light.css'
import '@ant-design/x-markdown/themes/dark.css'

import {
  PluginCodeBlock,
  registerPlugins,
} from './core/MarkdownPlugins'
import { customCardPlugin, customFormPlugin } from './components/CustomPlugins'




// ── 插件注册（新增插件只需在这里追加） ─────────────

registerPlugins([customFormPlugin, customCardPlugin])

// ── Mock 流式文本 ──────────────────────────────

const MOCK_TEXT = `# 






\`\`\`customForm
data:[{"name": "John", "age": 16}, {"name": "Jane", "age": 25}]
\`\`\`


`

/*

 \`\`\`customCard
 data:[{"title":"Welcome Card","description":"This is a simple custom card block."}, {"title": "Jane's Card", "description": "This is anotrd block."}]
\`\`\`


*/


// ── 主组件 ─────────────────────────────────────

export default function DemoPage() {
  const [isStreaming, setIsStreaming] = useState(false)
  const [charIndex, setCharIndex] = useState(0)
  const { theme: antdTheme } = theme.useToken()
  const themeClass = antdTheme.id === 0 ? 'x-markdown-light' : 'x-markdown-dark'
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const [currentContent, setCurrentContent] = useState('')
  const markdownRef = React.useRef(currentContent)
  markdownRef.current = currentContent

  const renderCode = useCallback(
    (codeProps: Parameters<typeof PluginCodeBlock>[0]) =>
      PluginCodeBlock(codeProps, { markdown: markdownRef.current }),
    [],
  )
  const markdownComponents = useMemo(() => ({ code: renderCode }), [renderCode])

  React.useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (charIndex >= MOCK_TEXT.length) {
      setCurrentContent(MOCK_TEXT)
      setIsStreaming(false)
      return
    }
    setIsStreaming(true)
    timerRef.current = setTimeout(() => {
      const nextIndex = Math.min(charIndex + 2, MOCK_TEXT.length)
      setCharIndex(nextIndex)
      const nextContent = MOCK_TEXT.slice(0, nextIndex)
      setCurrentContent(nextContent)
    }, 20)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [charIndex])

  return (
    <div
      style={{
        padding: 24,
        maxWidth: 800,
        margin: '0 auto',

      }}
    >
      <Button
        type="primary"
        size="small"
        onClick={() => {
          setCurrentContent('')
          setCharIndex(0)
          setIsStreaming(true)
        }}
      >
        Run Stream
      </Button>



      <XMarkdown
        className={themeClass}
        content={currentContent}
        paragraphTag="div"
        streaming={{
          hasNextChunk: isStreaming,
          enableAnimation: true,
        }}
        components={markdownComponents}
      />


    </div>
  )
}
