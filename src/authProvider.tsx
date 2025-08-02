/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import type { Session } from '@supabase/supabase-js'

const SessionContext = createContext<{
  session: Session | null
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}>({
  session: null,
  login: async () => {},
  logout: async () => {},
})

type Props = { children: React.ReactNode }
export const SessionProvider = ({ children }: Props) => {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const authStateListener = supabase.auth.onAuthStateChange(async (_, session) => {
      setSession(session)
      setIsLoading(false)
    })

    return () => {
      authStateListener.data.subscription.unsubscribe()
    }
  }, [supabase])

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      console.error(error)
    }

    if (data) {
      setSession(data.session)
    }
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error(error)
    }
    setSession(null)
  }

  return (
    <SessionContext.Provider value={{ session, login, logout }}>
      {isLoading ? <div>Loading...</div> : children}
    </SessionContext.Provider>
  )
}

export const useSession = () => {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return context
}
