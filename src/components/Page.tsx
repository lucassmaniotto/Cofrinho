import type { ReactNode } from 'react'

export default function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-xl animate-fade-up px-4 pb-28 pt-4">
      <header className="safe-top mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-brand-700">{title}</h1>
        {action}
      </header>
      {children}
    </main>
  )
}
