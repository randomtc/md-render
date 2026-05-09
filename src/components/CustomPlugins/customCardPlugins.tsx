import { Card, Skeleton, Typography } from 'antd'
import type { CodePlugin, CodePluginRenderProps } from '../../core/MarkdownPlugins/index'

interface CustomCardData {
  title?: string
  description?: string
}

type CustomCardPayload = CustomCardData | CustomCardData[]

function normalizeCards(data: CustomCardPayload | null): CustomCardData[] {
  if (!data) return []
  return Array.isArray(data) ? data : [data]
}

interface CustomCardLoadingProps {
  isBlockLoading: boolean
  isDataLoading: boolean
}

function CustomCardLoading({ isBlockLoading, isDataLoading }: CustomCardLoadingProps) {
  const loadingLabel = isBlockLoading
    ? 'Streaming customCard block...'
    : isDataLoading
      ? 'Completing customCard data...'
      : 'Loading customCard...'

  return (
    <Card size="small" style={{ marginTop: 12 }}>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
        {loadingLabel}
      </Typography.Text>
      <Skeleton active paragraph={{ rows: 2 }} title={{ width: '40%' }} />
    </Card>
  )
}

function CustomCardRender(props: CodePluginRenderProps<CustomCardPayload>) {
  console.log("🚀 ~ CustomCardRender ~ props:", props)
  const {
    completedData,
    rawDataText,
    isClosed,
    isDataComplete,
  } = props
  const cards = normalizeCards(completedData)
  const hasRawData = rawDataText !== null
  const isBlockLoading = !isClosed
  const isDataLoading = !isDataComplete

  if (cards.length === 0) {
    return hasRawData ? <CustomCardLoading isBlockLoading={isBlockLoading} isDataLoading={isDataLoading} /> : null
  }

  return (
    <>
      {cards.map((card, index) => (
        <Card key={index} size="small" style={{ marginTop: 12 }}>
          <Typography.Title level={5} style={{ marginBottom: 8 }}>
            {card?.title ?? 'Card Title'}
          </Typography.Title>
          <Typography.Text type="secondary">{card?.description ?? 'No description'}</Typography.Text>
        </Card>
      ))}
    </>
  )
}

const customCardPlugin: CodePlugin<CustomCardPayload> = {
  name: 'customCard',
  render: CustomCardRender,
}

export default customCardPlugin
