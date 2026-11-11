import { useCallback, useEffect, useState } from 'react'
import { getMyNotifications, getUnreadCount, markAllRead } from '@/services/notifications'
import type { NotificationRow } from '@/types'

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationRow[]>([])
  const [unread, setUnread] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      setNotifications(await getMyNotifications())
      setUnread(await getUnreadCount())
    } finally { setIsLoading(false) }
  }, [])

  useEffect(() => {
    refresh()
    const interval = setInterval(refresh, 30000)
    return () => clearInterval(interval)
  }, [refresh])

  const markRead = async () => { await markAllRead(); await refresh() }

  return { notifications, unread, isLoading, refresh, markRead }
}
