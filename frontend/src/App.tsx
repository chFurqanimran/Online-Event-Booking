import React from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'

const Shell: React.FC = () => {
  const location = useLocation()
  const path = location.pathname.toLowerCase()
  const hidePatterns = [
    /^\/auth(\/|$)/,
    /^\/bookings\/[^/]+\/receipt$/,
    /^\/checkout(\/|$)/,
  ]
  const showNavbar = !hidePatterns.some(rx => rx.test(path))

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-100">
      {showNavbar && <Navbar />}
      <main className="container mx-auto flex-grow px-4 py-8">
        <AppRoutes />
      </main>
      <Footer />
    </div>
  )
}

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  )
}

export default App
