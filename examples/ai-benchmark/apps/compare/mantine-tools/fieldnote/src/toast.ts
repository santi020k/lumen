import { notifications } from '@mantine/notifications'

export function showToast(title: string, message: string) {
  notifications.show({
    title,
    message,
    closeButtonProps: { 'aria-label': 'Dismiss notification' }
  })
}
