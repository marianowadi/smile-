import { Link, useLocation } from 'react-router-dom'
import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import { Login } from './Login'
import { useSession } from '../authProvider'
import { useState } from 'react'
import { Toaster } from './ui/sonner'

interface LayoutProps {
  children: React.ReactNode
}

export function Layout({ children }: LayoutProps) {
  const { session, logout } = useSession()
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const location = useLocation()

  const isLeaderboardPage = location.pathname === '/leaderboard'
  const isChallengePage = location.pathname === '/challenge'

  return (
    <div
      className="h-screen p-4"
      style={{
        backgroundColor: '#ffedd6',
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='48' height='32' viewBox='0 0 48 32' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ff7a05' fill-opacity='0.12'%3E%3Cpath d='M27 32c0-3.314 2.686-6 6-6 5.523 0 10-4.477 10-10S38.523 6 33 6c-3.314 0-6-2.686-6-6h2c0 2.21 1.79 4 4 4 6.627 0 12 5.373 12 12s-5.373 12-12 12c-2.21 0-4 1.79-4 4h-2zm-6 0c0-3.314-2.686-6-6-6-5.523 0-10-4.477-10-10S9.477 6 15 6c3.314 0 6-2.686 6-6h-2c0 2.21-1.79 4-4 4C8.373 4 3 9.373 3 16s5.373 12 12 12c2.21 0 4 1.79 4 4h2z' /%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }}
    >
      <div className="flex flex-col items-center h-full gap-8">
        <Card className="w-2/3 bg-main relative">
          <CardContent>
            <nav className="flex items-center justify-between">
              <Link to="/" className="text-4xl font-bold hover:opacity-80 transition-opacity">
                Smile!
              </Link>
              <div className="flex items-center gap-2">
                {session && (
                  <>
                    <Link to="/leaderboard">
                      <Button
                        variant={isLeaderboardPage ? 'default' : 'neutral'}
                        className={isLeaderboardPage ? 'bg-main' : ''}
                      >
                        Leaderboard
                      </Button>
                    </Link>
                    <Link to="/challenge">
                      <Button
                        variant={isChallengePage ? 'default' : 'neutral'}
                        className={isChallengePage ? 'bg-main' : ''}
                      >
                        Challenges
                      </Button>
                    </Link>
                  </>
                )}
                {session ? (
                  <Button variant="neutral" onClick={() => logout()}>
                    Log out
                  </Button>
                ) : (
                  <Button variant="neutral" onClick={() => setIsLoginOpen(!isLoginOpen)}>
                    Log in
                  </Button>
                )}
                {isLoginOpen && <Login onExit={() => setIsLoginOpen(false)} />}
              </div>
            </nav>
          </CardContent>
        </Card>

        {children}
      </div>
      <Toaster position="bottom-right" />
    </div>
  )
}
