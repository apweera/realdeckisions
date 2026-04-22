import { useState } from 'react'
import Home from './screens/Home'
import Categories from './screens/Categories'
import Submit from './screens/Submit'
import BottomNav from './components/BottomNav'
import './App.css'

export default function App() {
  const [tab, setTab] = useState('home')
  const [categoryFilter, setCategoryFilter] = useState(null)

  function handleSelectCategory(name) {
    setCategoryFilter(name)
    setTab('home')
  }

  function handleChangeTab(next) {
    // Switching away from Home via the nav shouldn't wipe the filter, but
    // tapping "Home" with a filter active should return to the full deck.
    if (next === 'home' && tab === 'home') {
      setCategoryFilter(null)
    }
    setTab(next)
  }

  return (
    <>
      <main className="wyr-app">
        {tab === 'home' && (
          <Home
            categoryFilter={categoryFilter}
            onClearCategory={() => setCategoryFilter(null)}
          />
        )}
        {tab === 'categories' && (
          <Categories onSelectCategory={handleSelectCategory} />
        )}
        {tab === 'submit' && <Submit onDone={() => setTab('home')} />}
      </main>
      <BottomNav active={tab} onChange={handleChangeTab} />
    </>
  )
}
