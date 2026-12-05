import { Text, Title } from '@mantine/core'

interface SectionTitleProps {
  id: string
  title: string
  description: string
}

export function SectionTitle({ id, title, description }: SectionTitleProps) {
  return (
    <div>
      <Title order={2} size="h4" id={id} c="var(--mantine-color-bright)">
        {title}
      </Title>
      <Text size="sm">{description}</Text>
    </div>
  )
}
