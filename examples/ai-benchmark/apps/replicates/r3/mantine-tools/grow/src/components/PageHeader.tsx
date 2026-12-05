import { useEffect, useRef } from 'react'
import { Stack, Text, Title } from '@mantine/core'

interface PageHeaderProps {
  title: string
  description: string
  focusOnMount: boolean
}

export function PageHeader({ title, description, focusOnMount }: PageHeaderProps) {
  const ref = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusOnMount) ref.current?.focus()
  }, [focusOnMount])

  return (
    <Stack gap={4}>
      <Title order={1} size="h2" ref={ref} tabIndex={-1} className="page-title" data-page-title>
        {title}
      </Title>
      <Text size="sm" c="dimmed">
        {description}
      </Text>
    </Stack>
  )
}
