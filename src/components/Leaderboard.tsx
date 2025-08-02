import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { supabase } from '@/supabaseClient'
import { Loader2Icon } from 'lucide-react'

// Define the type for leaderboard data
interface LeaderboardEntry {
  user_email: string
  avg_score: number
  entry_count: number
  rank: number
}

export function Leaderboard() {
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLeaderboardData = async () => {
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('smiles')
          .select('user_email, score')
          .order('score', { ascending: false })

        if (error) {
          console.error('Error fetching leaderboard data:', error)
          return
        }

        // Process the data to get distinct users with average scores and counts
        const userStats = new Map<string, { totalScore: number; count: number }>()

        data?.forEach(entry => {
          const email = entry.user_email
          if (userStats.has(email)) {
            const stats = userStats.get(email)!
            stats.totalScore += entry.score
            stats.count += 1
          } else {
            userStats.set(email, { totalScore: entry.score, count: 1 })
          }
        })

        // Convert to array and calculate averages (convert 0-1 to 0-100)
        const processedData: LeaderboardEntry[] = Array.from(userStats.entries())
          .map(([email, stats]) => ({
            user_email: email,
            avg_score: Math.round((stats.totalScore / stats.count) * 100),
            entry_count: stats.count,
            rank: 0, // Will be set after sorting
          }))
          .sort((a, b) => b.avg_score - a.avg_score)
          .map((entry, index) => ({
            ...entry,
            rank: index + 1,
          }))

        console.log('Processed leaderboard data:', processedData)
        setLeaderboardData(processedData)
      } catch (error) {
        console.error('Error processing leaderboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchLeaderboardData()
  }, [])

  if (loading) {
    return (
      <div className="h-screen p-4 flex flex-col items-center justify-center">
        <Loader2Icon className="size-18 animate-spin !text-main" />
        <p>Loading challenges...</p>
      </div>
    )
  }

  return (
    <div className="h-screen p-4">
      <div className="flex flex-col items-center h-full gap-8">
        <Card className="w-full bg-main">
          <CardContent>
            <nav className="flex items-center justify-between">
              <h1 className="text-4xl font-bold">Leaderboard</h1>
            </nav>
          </CardContent>
        </Card>

        <div className="w-full">
          <Card className="bg-white p-8">
            <CardContent>
              <h2 className="text-3xl font-bold mb-6 text-center">Top Smilers This Week</h2>

              <div className="space-y-4 max-h-[500px] overflow-y-auto w-[500px]">
                {leaderboardData.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No smile data available yet. Be the first to start smiling!
                  </div>
                ) : (
                  leaderboardData.map((user, index) => (
                    <motion.div
                      key={user.user_email}
                      initial={{ opacity: 0, x: -50 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        user.rank <= 3
                          ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`text-2xl font-bold ${
                            user.rank === 1
                              ? 'text-yellow-500'
                              : user.rank === 2
                              ? 'text-gray-400'
                              : user.rank === 3
                              ? 'text-orange-600'
                              : 'text-gray-500'
                          }`}
                        >
                          #{user.rank}
                        </div>
                        <div className="text-4xl">
                          {user.rank === 1 ? '🥇' : user.rank === 2 ? '🥈' : user.rank === 3 ? '🥉' : '😊'}
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{user.user_email}</h3>
                          <p className="text-sm text-gray-600">
                            {user.entry_count} smile{user.entry_count !== 1 ? 's' : ''} recorded
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-2xl font-bold text-green-600">{user.avg_score}%</div>
                        <div className="text-sm text-gray-500">avg score</div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>

              <div className="mt-8 text-center">
                <p className="text-gray-600 mb-4">Want to join the leaderboard?</p>
                <Button onClick={() => window.history.back()}>Start Smiling Now!</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
