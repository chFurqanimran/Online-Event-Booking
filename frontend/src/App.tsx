import React from 'react'
import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'

/**
 * Main App Component
 * 
 * Responsibilities:
 * - Wrap the application with BrowserRouter for routing
 * - Render the main AppRoutes which contains all application screens
 */
const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
