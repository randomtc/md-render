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

function CustomCardLoading() {
  return (
    <Card size="small" style={{ marginTop: 12 }}>
      <Skeleton active paragraph={{ rows: 2 }} title={{ width: '40%' }} />
    </Card>
  )
}

function CustomCardRender(props: CodePluginRenderProps<CustomCardPayload>) {
  const { data, raw } = props
  console.log("🚀 ~ CustomCardRender ~ props:", props)
  const cards = normalizeCards(data)
  const hasDataMarker = raw.includes('data:')

  if (cards.length === 0) return hasDataMarker ? <CustomCardLoading /> : null

  return (
    <>
      {cards.map((card, index) => (
        <Card key={index} size="small" style={{ marginTop: 12 }}>
          <Typography.Title level={5} style={{ marginBottom: 8 }}>
            {card.title ?? 'Card Title'}
          </Typography.Title>
          <Typography.Text type="secondary">{card.description ?? 'No description'}</Typography.Text>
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
