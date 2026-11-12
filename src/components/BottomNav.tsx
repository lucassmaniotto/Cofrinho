import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Início', icon: '🏠', end: true },
  { to: '/lancar', label: 'Lançar', icon: '➕', end: false },
  { to: '/fixas', label: 'Fixas', icon: '🔁', end: false },
  { to: '/relatorios', label: 'Relatórios', icon: '📊', end: false },
]

export default function BottomNav() {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white">
      <ul className="mx-auto flex max-w-xl">
        {items.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-xs ${isActive ? 'font-semibold text-brand-700' : 'text-slate-500'}`
              }
            >
              <span className="text-xl leading-none" aria-hidden>
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
