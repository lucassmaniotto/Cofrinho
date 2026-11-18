import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined

export type PushStatus =
  | 'unconfigured'
  | 'desktop'
  | 'use-chrome'
  | 'install-required'
  | 'unsupported'
  | 'denied'
  | 'off'
  | 'on'

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const isAndroid = () => /android/i.test(navigator.userAgent)
// Samsung Internet e outros navegadores do Android entregam push de forma instável; só o Chrome é suportado.
const isAndroidChrome = () => isAndroid() && /chrome/i.test(navigator.userAgent) && !/samsungbrowser|edg|opr|firefox|ucbrowser|miui/i.test(navigator.userAgent)
const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

function withTimeout<T>(promise: Promise<T>, message: string, ms = 10_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

const SW_NOT_READY = 'O serviço de notificações não iniciou. Feche o app por completo, abra de novo e tente outra vez.'

const readyRegistration = () => withTimeout(navigator.serviceWorker.ready, SW_NOT_READY)

async function currentSubscription() {
  const registration = await readyRegistration()
  return registration.pushManager.getSubscription()
}

/** Remove a inscrição deste aparelho, usada ao desativar ou sair da conta. */
export async function removePushSubscription() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
  const subscription = await currentSubscription()
  if (!subscription) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
  await subscription.unsubscribe()
}

/** Estados que dependem só do aparelho e do navegador; null quando já dá para consultar a inscrição. */
function platformStatus(): PushStatus | null {
  if (!vapidPublicKey) return 'unconfigured'
  if (!isIos() && !isAndroid()) return 'desktop'
  if (isAndroid() && !isAndroidChrome()) return 'use-chrome'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return isIos() && !isStandalone() ? 'install-required' : 'unsupported'
  }
  if (Notification.permission === 'denied') return 'denied'
  return null
}

export function usePushNotifications() {
  const [status, setStatus] = useState<PushStatus>(() => platformStatus() ?? 'off')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    const fixed = platformStatus()
    if (fixed) return setStatus(fixed)
    const subscription = await currentSubscription()
    setStatus(subscription && Notification.permission === 'granted' ? 'on' : 'off')
  }, [])

  useEffect(() => {
    const check = () => refresh().catch(() => setStatus('off'))
    check()
    // Relê ao voltar das configurações do celular, onde a permissão pode ter mudado.
    const onVisible = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', check)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', check)
    }
  }, [refresh])

  async function enable() {
    setBusy(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') return await refresh()
      const registration = await readyRegistration()
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await withTimeout(
          registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey!),
          }),
          'O aparelho não respondeu ao registrar as notificações. Verifique a conexão e tente de novo.',
          20_000,
        ))
      const { endpoint, keys } = subscription.toJSON()
      const { error } = await supabase.rpc('save_push_subscription', {
        p_endpoint: endpoint,
        p_p256dh: keys?.p256dh,
        p_auth: keys?.auth,
      })
      if (error) throw error
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    try {
      await removePushSubscription()
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  return { status, busy, enable, disable }
}
