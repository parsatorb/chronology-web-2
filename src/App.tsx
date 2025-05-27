import { useState } from 'react'
import { Provider } from 'react-redux'
import { store } from '@/store/store'
import { Sidebar } from '@/components/layout/Sidebar'
import { MainContent } from '@/components/layout/MainContent'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <Provider store={store}>
      <div className="flex h-screen bg-background">
        <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
        <MainContent />
      </div>
    </Provider>
  )
}

export default App
