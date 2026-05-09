import XMarkdown from '@ant-design/x-markdown'
import { Button, Select, Slider, Space, theme, Typography } from 'antd'
import React, { useCallback, useMemo, useState } from 'react'
import '@ant-design/x-markdown/themes/light.css'
import '@ant-design/x-markdown/themes/dark.css'

import {
  PluginCodeBlock,
  registerPlugins,
} from './core/MarkdownPlugins'
import { customCardPlugin, customFormPlugin } from './components/CustomPlugins'
import type { ComponentProps } from '@ant-design/x-markdown'
import { CodeHighlighter } from '@ant-design/x';
import { TEST_TEXT_MAP, type TestCaseKey } from './mockStreamingText'




// ── 插件注册（新增插件只需在这里追加） ─────────────

registerPlugins([customFormPlugin, customCardPlugin])
const CUSTOM_PLUGIN_LANGS = new Set(['customForm', 'customCard'])



const SPEED_PRESET_MAP = {
  slow: { charsPerTick: 1, delayMs: 80 },
  normal: { charsPerTick: 2, delayMs: 30 },
  fast: { charsPerTick: 5, delayMs: 12 },
} as const

type SpeedPresetKey = keyof typeof SPEED_PRESET_MAP


// ── 主组件 ─────────────────────────────────────

export default function DemoPage() {
  const [isStreaming, setIsStreaming] = useState(false)
  const [charIndex, setCharIndex] = useState(0)
  const [selectedCase, setSelectedCase] = useState<TestCaseKey>('customForm')
  const [speedPreset, setSpeedPreset] = useState<SpeedPresetKey>('normal')
  const [charsPerTick, setCharsPerTick] = useState<number>(
    SPEED_PRESET_MAP.normal.charsPerTick,
  )
  const [typingDelayMs, setTypingDelayMs] = useState<number>(
    SPEED_PRESET_MAP.normal.delayMs,
  )
  const { theme: antdTheme } = theme.useToken()
  const themeClass = antdTheme.id === 0 ? 'x-markdown-light' : 'x-markdown-dark'
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const [currentContent, setCurrentContent] = useState('')
  const [sourceContent, setSourceContent] = useState<string>(
    TEST_TEXT_MAP.customForm,
  )
  const markdownRef = React.useRef(currentContent)
  markdownRef.current = currentContent

  // const renderCode = useCallback(
  //   (codeProps: Parameters<typeof PluginCodeBlock>[0]) =>
  //     PluginCodeBlock(codeProps, { markdown: markdownRef.current }),
  //   [],
  // )
  const renderCode = useCallback(
    (codeProps: ComponentProps) => {
      const { className, children } = codeProps
      const lang = className?.match(/language-([\w-]+)/)?.[1] ?? ''
      // 1) 自定义插件语言：走你现有插件体系
      if (CUSTOM_PLUGIN_LANGS.has(lang)) {
        return PluginCodeBlock(
          codeProps as Parameters<typeof PluginCodeBlock>[0],
          { markdown: markdownRef.current },
        )
      }
      // 2) 普通代码块：走 CodeHighlighter
      if (typeof children !== 'string') return null
      return <CodeHighlighter lang={lang}>{children}</CodeHighlighter>

    },
    [],
  )
  const markdownComponents = useMemo(() => ({ code: renderCode }), [renderCode])

  React.useEffect(() => {
    if (!isStreaming) return
    if (timerRef.current) clearTimeout(timerRef.current)
    if (charIndex >= sourceContent.length) {
      setCurrentContent(sourceContent)
      setIsStreaming(false)
      return
    }
    timerRef.current = setTimeout(() => {
      const nextIndex = Math.min(charIndex + charsPerTick, sourceContent.length)
      setCharIndex(nextIndex)
      const nextContent = sourceContent.slice(0, nextIndex)
      setCurrentContent(nextContent)
    }, typingDelayMs)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [charIndex, isStreaming, sourceContent, charsPerTick, typingDelayMs])

  return (
    <div
      style={{
        padding: 24,
        maxWidth: 800,
        margin: '0 auto',

      }}
    >
      <Space direction="vertical" size={12} style={{ width: '100%', marginBottom: 16 }}>
        <Space wrap>
          <Typography.Text strong>测试文本：</Typography.Text>
          <Select<TestCaseKey>
            value={selectedCase}
            style={{ width: 280 }}
            options={[
              { value: 'customForm', label: '仅 customForm' },
              { value: 'customCard', label: '仅 customCard' },
              { value: 'mixedMarkdown', label: '综合 Markdown 文本' },
              { value: 'imagePlaceholder', label: '图片占位符' },
            ]}
            onChange={(value) => setSelectedCase(value)}
          />
          <Button
            type="primary"
            size="small"
            onClick={() => {
              const nextSource = TEST_TEXT_MAP[selectedCase]
              setSourceContent(nextSource)
              setCurrentContent('')
              setCharIndex(0)
              setIsStreaming(true)
            }}
          >
            Run Stream
          </Button>
        </Space>

        <Space wrap align="center">
          <Typography.Text strong>速度预设：</Typography.Text>
          <Select<SpeedPresetKey>
            value={speedPreset}
            style={{ width: 160 }}
            options={[
              { value: 'slow', label: '慢速' },
              { value: 'normal', label: '标准' },
              { value: 'fast', label: '快速' },
            ]}
            onChange={(value) => {
              const preset = SPEED_PRESET_MAP[value]
              setSpeedPreset(value)
              setCharsPerTick(preset.charsPerTick)
              setTypingDelayMs(preset.delayMs)
            }}
          />
          <Typography.Text>每次字符数</Typography.Text>
          <Slider
            min={1}
            max={12}
            style={{ width: 160 }}
            value={charsPerTick}
            onChange={(value) => setCharsPerTick(value)}
          />
          <Typography.Text>间隔(ms)</Typography.Text>
          <Slider
            min={10}
            max={200}
            step={5}
            style={{ width: 200 }}
            value={typingDelayMs}
            onChange={(value) => setTypingDelayMs(value)}
          />
        </Space>
      </Space>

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
