import './BottomNav.css'

export default function BottomNav({ active, onChange }) {
  const tabs = [
    { id: 'home', label: 'Home', icon: HomeIcon },
    { id: 'categories', label: 'Categories', icon: GridIcon },
    { id: 'submit', label: 'Submit', icon: PlusIcon },
  ]

  return (
    <nav className="wyr-nav" aria-label="Primary">
      <ul className="wyr-nav__list">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = active === id
          return (
            <li key={id} className="wyr-nav__item">
              <button
                type="button"
                className={
                  'wyr-nav__btn' + (isActive ? ' wyr-nav__btn--active' : '')
                }
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onChange(id)}
              >
                <Icon active={isActive} />
                <span className="wyr-nav__label">{label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function svgProps(active) {
  return {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: active ? 'currentColor' : 'none',
    stroke: 'currentColor',
    strokeWidth: active ? 0 : 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
}

function HomeIcon({ active }) {
  return (
    <svg {...svgProps(active)}>
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  )
}

function GridIcon({ active }) {
  return (
    <svg {...svgProps(active)}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  )
}

function PlusIcon({ active }) {
  // A filled pill with a plus when active, outlined circle when not.
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={active ? 'currentColor' : 'none'}
      />
      <path
        d="M12 8v8M8 12h8"
        stroke={active ? '#fff' : 'currentColor'}
      />
    </svg>
  )
}
