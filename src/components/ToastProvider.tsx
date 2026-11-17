import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { LuCircleArrowDown, LuCircleArrowUp, LuInfo, LuX } from 'react-icons/lu'
import { ToastContext, type ToastTone } from '../hooks/useToast'

const TONES = {
  income: { Icon: LuCircleArrowUp, color: 'text-green-400' },
  expense: { Icon: LuCircleArrowDown, color: 'text-red-400' },
  info: { Icon: LuInfo, color: 'text-sky-300' },
} as const

interface Toast {
  id: number
  message: string
  tone: ToastTone
}

const DURATION_MS = 4000

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = nextId.current++
      setToasts((list) => [...list.slice(-2), { id, message, tone }])
      setTimeout(() => dismiss(id), DURATION_MS)
    },
    [dismiss],
  )

  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl flex-col items-center gap-2 px-4"
      >
        {toasts.map((t) => {
          const { Icon, color } = TONES[t.tone]
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-center gap-3 rounded-xl bg-[#0f172a] px-4 py-3 text-sm text-white shadow-lg ring-1 ring-white/10"
            >
              <Icon aria-hidden className={`shrink-0 text-xl ${color}`} />
              <span className="min-w-0 flex-1">{t.message}</span>
              <button type="button" aria-label="Fechar aviso" className="shrink-0 text-white/60" onClick={() => dismiss(t.id)}>
                <LuX aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
