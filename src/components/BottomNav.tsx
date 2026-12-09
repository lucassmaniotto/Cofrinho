import { NavLink } from 'react-router-dom'
import { LuChartColumn, LuHouse, LuPiggyBank, LuPlus, LuRepeat } from 'react-icons/lu'

const items = [
  { to: '/', label: 'Início', icon: LuHouse, end: true },
  { to: '/lancar', label: 'Lançar', icon: LuPlus, end: false },
  { to: '/caixinhas', label: 'Caixinhas', icon: LuPiggyBank, end: false },
  { to: '/fixas', label: 'Fixas', icon: LuRepeat, end: false },
  { to: '/relatorios', label: 'Relatórios', icon: LuChartColumn, end: false },
]

export default function BottomNav() {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-surface">
      <ul className="mx-auto flex max-w-xl">
        {items.map(({ icon: Icon, ...item }) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-xs ${isActive ? 'font-semibold text-brand-700' : 'text-slate-500'}`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`text-xl leading-none transition-transform duration-200 ${isActive ? '-translate-y-0.5 scale-125' : ''}`}
                    aria-hidden
                  >
                    <Icon />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
