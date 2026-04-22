import { Form, Input, Skeleton } from 'antd'
import { useRef } from 'react'
import type { CodePlugin, CodePluginRenderProps } from '../../core/MarkdownPlugins/index'

type CustomFormRow = Record<string, unknown>
type CustomFormData = CustomFormRow[] | CustomFormRow

function normalizeRows(data: CustomFormData | null): CustomFormRow[] {
  if (!data) return []
  if (Array.isArray(data)) return data
  return [data]
}

// ─────────────────────────────────────────────
// Loading 占位
// ─────────────────────────────────────────────

interface CustomFormLoadingProps {
  isBlockLoading: boolean
  isDataLoading: boolean
}

function CustomFormLoading({ isBlockLoading, isDataLoading }: CustomFormLoadingProps) {
  const loadingLabel = isBlockLoading
    ? 'Streaming customForm block...'
    : isDataLoading
      ? 'Completing customForm data...'
      : 'Loading customForm...'

  return (
    <div
      style={{
        marginTop: 12,
        padding: '12px 16px',
        background: '#f5f7fa',
        borderRadius: 8,
        border: '1px dashed #d9d9d9',
      }}
    >
      <div style={{ marginBottom: 8, color: '#8c8c8c', fontSize: 12 }}>{loadingLabel}</div>
      <Skeleton.Input active size="small" style={{ width: 200, marginRight: 8 }} />
      <Skeleton.Input active size="small" style={{ width: 200 }} />
    </div>
  )
}

// ─────────────────────────────────────────────
// 渲染组件
// ─────────────────────────────────────────────

function CustomFormRender(props: CodePluginRenderProps<CustomFormData>) {
  console.log("🚀 ~ CustomFormRender ~ props:", props)
  const {
    data,
    completedData,
    rawDataText,
    isClosed,
    isDataComplete,
  } = props
  const parsedRows = normalizeRows(completedData ?? data)
  const lastStableRowsRef = useRef<CustomFormRow[]>([])
  if (parsedRows.length > 0) {
    lastStableRowsRef.current = parsedRows
  }

  const rows = parsedRows.length > 0 ? parsedRows : lastStableRowsRef.current
  const [form] = Form.useForm()
  const hasRawData = rawDataText !== null
  const isBlockLoading = !isClosed
  const isDataLoading = !isDataComplete
  const fields = rows.length > 0 ? Object.keys(rows[0]) : []

  if (rows.length === 0) {
    return hasRawData ? <CustomFormLoading isBlockLoading={isBlockLoading} isDataLoading={isDataLoading} /> : null
  }

  return (
    <div
      style={{
        marginTop: 12,
        padding: '12px 16px',
        background: '#f5f7fa',
        borderRadius: 8,
        border: '1px solid #e8e8e8',
        backgroundColor: 'white',
      }}
    >
      {rows.map((row, rowIndex) => (
        <Form
          key={rowIndex}
          form={rowIndex === 0 ? form : undefined}
          layout="inline"
          initialValues={row}
          size="small"
          style={{ marginBottom: rowIndex < rows.length - 1 ? 8 : 0 }}
        >
          {fields.map(field => (
            <Form.Item key={field} name={field} label={field}>
              <Input style={{ width: 120 }} />
            </Form.Item>
          ))}
        </Form>
      ))}
    </div>
  )
}

// ─────────────────────────────────────────────
// 导出插件
// ─────────────────────────────────────────────

/**
 * customForm 插件
 *
 * Markdown 用法：
 * ```customForm
 * data:[{"name":"John","age":16}]
 * ```
 */
const customFormPlugin: CodePlugin<CustomFormData> = {
  name: 'customForm',
  render: CustomFormRender,
}

export default customFormPlugin
