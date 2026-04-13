import XMarkdown from '@ant-design/x-markdown'
import { Button, theme } from 'antd'
import React, { useState } from 'react'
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



 \`\`\`customCard
 data:[{"title":"Welcome Card","description":"This is a simple custom card block."}, {"title": "Jane's Card", "description": "This is anotrd block."}]
\`\`\`




`

/*


\`\`\`customForm
data:[{"name": "John", "age": 16}, {"name": "Jane", "age": 25}]
\`\`\`


*/


// ── 主组件 ─────────────────────────────────────

export default function DemoPage() {
  const [isStreaming, setIsStreaming] = useState(false)
  const [charIndex, setCharIndex] = useState(0)
  const { theme: antdTheme } = theme.useToken()
  const themeClass = antdTheme.id === 0 ? 'x-markdown-light' : 'x-markdown-dark'
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentContent = MOCK_TEXT.slice(0, charIndex)


  React.useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (charIndex >= MOCK_TEXT.length) {
      setIsStreaming(false)
      return
    }
    setIsStreaming(true)
    timerRef.current = setTimeout(() => {
      setCharIndex(prev => Math.min(prev + 2, MOCK_TEXT.length))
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
          tail: false,

        }}
        components={{

          code: PluginCodeBlock,
        }}
      />


    </div>
  )
}
