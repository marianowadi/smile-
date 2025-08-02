import { useState, useEffect } from 'react'
import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { motion } from 'motion/react'
import { supabase } from '../supabaseClient'
import { useSession } from '../authProvider'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Loader2Icon } from 'lucide-react'

// Challenge data structure with profiles
interface Challenge {
  id: number
  created_at: string
  challenger_profile_id: string
  challenged_profile_id: string
  completed: boolean
  deadline: string
  challenger_profile?: {
    user_id: string
    email: string
    name: string
  }
  challenged_profile?: {
    user_id: string
    email: string
    name: string
  }
}

// Profile data structure
interface Profile {
  id: string
  user_id: string
  email: string
  created_at: string
}

export function Challenge() {
  const { session } = useSession()
  const navigate = useNavigate()
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [challengeEmail, setChallengeEmail] = useState('')
  const [creatingChallenge, setCreatingChallenge] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list')

  // Fetch challenges where user is challenger or challenged
  const fetchChallenges = async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('challenges')
        .select(
          '*, challenger_profile:challenger_profile_id(user_id, email, name), challenged_profile:challenged_profile_id(user_id, email, name)',
        )
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching challenges:', error)
        return
      }

      console.log('Debugging: ', data)

      setChallenges(data || [])
    } catch (error) {
      console.error('Error fetching challenges:', error)
    } finally {
      setLoading(false)
    }
  }

  // Fetch all profiles for challenge creation
  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.from('profiles').select('*') // Exclude current user

      if (error) {
        console.error('Error fetching users:', error)
        return
      }

      console.log('Debugging: ', data)

      setUsers(data || [])
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }

  // Create a new challenge
  const createChallenge = async () => {
    if (!session?.user?.id || !challengeEmail.trim()) return

    try {
      setCreatingChallenge(true)

      // Find profile by email
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', challengeEmail.trim())
        .single()

      if (profileError || !profileData) {
        alert('User not found with that email address')
        return
      }

      // Get current user's profile
      const { data: currentProfileData, error: currentProfileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .single()

      if (currentProfileError || !currentProfileData) {
        alert('Your profile not found. Please contact support.')
        return
      }
      // Set deadline to 24 hours from now
      const deadline = new Date()
      deadline.setHours(deadline.getHours() + 24)

      const { error } = await supabase.from('challenges').insert({
        challenger_profile_id: currentProfileData.id,
        challenged_profile_id: profileData.id,
        completed: false,
        deadline: deadline.toISOString(),
      })

      if (error) {
        console.error('Error creating challenge:', error)
        toast.error('Failed to create challenge')
        return
      }

      // Reset form and refresh challenges
      toast.success('Challenge created successfully!')
      setChallengeEmail('')
      setViewMode('list')
      await fetchChallenges()
    } catch (error) {
      console.error('Error creating challenge:', error)
      toast.error('Failed to create challenge')
    } finally {
      setCreatingChallenge(false)
    }
  }

  // Accept a challenge
  const acceptChallenge = async (challengeId: number) => {
    return navigate(`/${challengeId}`)
  }

  useEffect(() => {
    if (session?.user?.id) {
      fetchChallenges()
      fetchUsers()
    }
  }, [session?.user?.id])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const isExpired = (deadline: string) => {
    return new Date(deadline) < new Date()
  }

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
        <Card className="w-[50dvw] bg-main">
          <CardContent>
            <nav className="flex flex-col lg:flex-row items-center justify-between gap-4">
              <h1 className="text-4xl font-bold">Challenges</h1>
              <div className="flex gap-2">
                <Button variant={viewMode === 'list' ? 'default' : 'neutral'} onClick={() => setViewMode('list')}>
                  My Challenges
                </Button>
                <Button variant={viewMode === 'create' ? 'default' : 'neutral'} onClick={() => setViewMode('create')}>
                  Create Challenge
                </Button>
              </div>
            </nav>
          </CardContent>
        </Card>

        <div className="w-full">
          {viewMode === 'list' && (
            <Card className="bg-white p-8">
              <CardContent>
                <h2 className="text-3xl font-bold mb-6 text-center">My Challenges</h2>

                {challenges.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 mb-4">No challenges yet!</p>
                    <Button onClick={() => setViewMode('create')}>Create Your First Challenge</Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {challenges.map(challenge => {
                      // Determine if current user is challenger or challenged
                      const isChallenger = challenge.challenger_profile?.user_id === session?.user?.id
                      const isExpiredChallenge = isExpired(challenge.deadline)

                      return (
                        <motion.div
                          key={challenge.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`p-4 rounded-lg border ${
                            challenge.completed
                              ? 'border-green-200 bg-green-50'
                              : isExpiredChallenge
                              ? 'border-red-200 bg-red-50'
                              : 'border-amber-200 bg-amber-50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <span
                                  className={`text-sm font-medium px-2 py-1 rounded ${
                                    challenge.completed
                                      ? 'bg-green-200 text-green-800'
                                      : isExpiredChallenge
                                      ? 'bg-red-200 text-red-800'
                                      : 'bg-main text-white'
                                  }`}
                                >
                                  {challenge.completed ? 'Completed' : isExpiredChallenge ? 'Expired' : 'Active'}
                                </span>
                                <span className="text-sm text-gray-500">
                                  {isChallenger
                                    ? `You challenged ${challenge.challenged_profile?.name}`
                                    : `You were challenged by ${challenge.challenger_profile?.name}`}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600">Created: {formatDate(challenge.created_at)}</p>
                              <p className="text-sm text-gray-600">Deadline: {formatDate(challenge.deadline)}</p>
                            </div>

                            {!challenge.completed && !isExpiredChallenge && !isChallenger && (
                              <Button size="sm" onClick={() => acceptChallenge(challenge.id)}>
                                Accept Challenge
                              </Button>
                            )}
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {viewMode === 'create' && (
            <Card className="bg-white p-8">
              <CardContent>
                <h2 className="text-3xl font-bold mb-6 text-center">Create a Challenge</h2>
                <p className="text-gray-600 text-center mb-8">
                  Challenge another user to a smile-off! They'll have 24 hours to respond.
                </p>

                <div className="max-w-md mx-auto space-y-4">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                      User Email
                    </label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter user's email address"
                      value={challengeEmail}
                      onChange={e => setChallengeEmail(e.target.value)}
                      className="w-full"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={createChallenge}
                      disabled={!challengeEmail.trim() || creatingChallenge}
                      className="flex-1"
                    >
                      {creatingChallenge ? 'Creating...' : 'Create Challenge'}
                    </Button>
                    <Button variant="neutral" onClick={() => setViewMode('list')}>
                      Cancel
                    </Button>
                  </div>

                  {users.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-lg font-semibold mb-3">Available Users</h3>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {users
                          .filter(user => user.user_id !== session?.user?.id)
                          .map(user => (
                            <div
                              key={user.id}
                              className="p-2 rounded border cursor-pointer hover:bg-gray-50"
                              onClick={() => setChallengeEmail(user.email)}
                            >
                              <p className="text-sm">{user.email}</p>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
