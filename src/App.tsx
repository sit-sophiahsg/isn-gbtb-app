import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Join } from './pages/Join'
import { Passport } from './pages/Passport'
import { Plant } from './pages/Plant'
import { Postcard } from './pages/Postcard'
import { StampActivity } from './pages/StampActivity'
import { SessionProvider, useSession } from './state/session'

function RequireStudent({ children }: { children: ReactNode }) {
  const { loading, student } = useSession()
  if (loading) return <Splash />
  if (!student) return <Navigate to="/join" replace />
  return children
}

function Home() {
  const { loading, student } = useSession()
  if (loading) return <Splash />
  return <Navigate to={student ? '/passport' : '/join'} replace />
}

function JoinRoute() {
  const { loading, student } = useSession()
  if (loading) return <Splash />
  return student ? <Navigate to="/passport" replace /> : <Join />
}

function Splash() {
  return <div className="min-h-dvh bg-cover" aria-busy="true" />
}

const student = (el: ReactNode) => <RequireStudent>{el}</RequireStudent>

export default function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/join" element={<JoinRoute />} />
          <Route path="/passport" element={student(<Passport />)} />
          <Route path="/stamp/:key" element={student(<StampActivity />)} />
          <Route path="/postcard" element={student(<Postcard />)} />
          <Route path="/plant" element={student(<Plant />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  )
}
