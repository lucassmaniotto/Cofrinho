export const inputClass =
  'w-full rounded-xl border border-slate-300 bg-surface px-3 py-3 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100'

export const primaryButton =
  'w-full rounded-xl bg-brand-700 px-4 py-3 text-base font-semibold text-white active:bg-brand-600 disabled:opacity-50'

export const secondaryButton =
  'rounded-xl border border-slate-300 bg-surface px-4 py-3 text-base font-medium text-slate-700 active:bg-slate-100 disabled:opacity-50'

export const dangerButton =
  'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-700 active:bg-red-100 disabled:opacity-50'

export const labelClass = 'mb-1 block text-sm font-medium text-slate-600'

export const badgeClass =
  'ml-1.5 inline-block rounded-full bg-brand-100 px-1.5 py-0.5 align-middle text-[10px] font-bold leading-none text-brand-700'

export const cardClass = 'rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-slate-200'

export const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Algo deu errado'
