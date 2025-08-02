import { useEffect, useState } from 'react'
import { Button } from './ui/button'
import { motion } from 'motion/react'
import { supabase } from '@/supabaseClient'
import { differenceInMinutes, format, formatDistanceToNow, isToday, isYesterday, parseISO } from 'date-fns'
import { useSession } from '@/authProvider'
import { useParams } from 'react-router-dom'
import { Video } from './Video'
import { toast } from 'sonner'
import { Loader2Icon } from 'lucide-react'

export function HomePage() {
  const { session } = useSession()
  const { challengeId } = useParams()

  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [isLoadingSmile, setIsLoadingSmile] = useState(false)
  const [isSavingSmile, setIsSavingSmile] = useState(false)
  const [hasSmiled, setHasSmiled] = useState(false)
  const [smileScore, setSmileScore] = useState(0)
  const [lastSmileDate, setLastSmileDate] = useState<Date | null>(null)

  const handleOpenCamera = () => {
    setIsCameraOpen(true)
  }

  // Format the last smile date for display
  const formatLastSmileDate = (date: Date) => {
    if (isToday(date)) {
      return `You smiled today at ${format(date, 'h:mm a')}`
    } else if (isYesterday(date)) {
      return `You smiled yesterday at ${format(date, 'h:mm a')}`
    } else {
      return `You last smiled ${formatDistanceToNow(date, { addSuffix: true })}`
    }
  }
  const fetchLastSmileDate = async () => {
    setIsLoadingSmile(true)
    const { data, error } = await supabase
      .from('smiles')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
    if (error) console.error('Error fetching last smile date:', error)
    if (data && data.length > 0) {
      const value = data[0].created_at
      setLastSmileDate(parseISO(value))
    }
    setIsLoadingSmile(false)
  }

  useEffect(() => {
    //   setup()
    fetchLastSmileDate()
    const interval = setInterval(() => {
      fetchLastSmileDate()
    }, 1000 * 60 * 5)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const saveSmile = async () => {
      setIsSavingSmile(true)
      if (challengeId) {
        console.log('Saving smile for challenge')
        const { data, error } = await supabase
          .from('smiles')
          .insert({
            score: smileScore,
            user_id: session?.user.id,
            user_email: session?.user.email,
          })
          .select()
          .single()
        console.log('Debugging: ', error)
        if (error) {
          console.error(error)
        }
        console.log('Debugging: ', data)
        if (data) {
          console.log(data)
          const { data: challengeData, error: challengeError } = await supabase
            .from('challenges')
            .update({ completed: true, smile_id: data.id })
            .eq('id', challengeId)
            .select()
            .single()
          if (challengeError) {
            console.error(challengeError)
          }
          console.log('Debugging: ', challengeData)
          if (challengeData) {
            console.log(challengeData)
            toast.success('Challenge completed!')
          }
          setLastSmileDate(new Date())
        }
        setIsSavingSmile(false)
      } else if (hasSmiled && lastSmileDate && differenceInMinutes(new Date(), lastSmileDate) > 3) {
        console.log('Saving smile')
        const { data, error } = await supabase
          .from('smiles')
          .insert({
            score: smileScore,
            user_id: session?.user.id,
            user_email: session?.user.email,
          })
          .select()
          .single()
        console.log('Debugging: ', error)
        if (error) {
          console.error(error)
        }
        console.log('Debugging: ', data)
        if (data) {
          console.log(data)
          setLastSmileDate(new Date())
          toast.success('Smile recorded!')
        }
        setIsSavingSmile(false)
      }
      setIsSavingSmile(false)
    }

    if (hasSmiled && session?.user.id) {
      saveSmile()
    }
  }, [hasSmiled, challengeId, session?.user.id])

  const handleCloseCamera = () => {
    setIsCameraOpen(false)
    setHasSmiled(false)
    setSmileScore(0)
  }

  return (
    <>
      <h1 className="text-6xl font-bold text-center mt-12">
        {lastSmileDate ? formatLastSmileDate(lastSmileDate) : 'Have you smiled today?'}
      </h1>

      {lastSmileDate && (
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xl text-black text-center mt-2"
        >
          {isToday(lastSmileDate) ? 'Great job! Keep spreading joy! 😊' : 'Time for another smile! 😄'}
        </motion.p>
      )}
      {!isCameraOpen && (
        <div className="flex flex-col items-center justify-center h-[320px]">
          <Button onClick={handleOpenCamera}>Open Camera</Button>
        </div>
      )}
      {isCameraOpen && (
        <Video
          setSmileScore={setSmileScore}
          setHasSmiled={setHasSmiled}
          smileScore={smileScore}
          onClose={handleCloseCamera}
        />
      )}

      {isSavingSmile && (
        <div className="flex items-center justify-center h-svh absolute top-0 left-0 w-full bg-black/50">
          <Loader2Icon className="size-18 animate-spin !text-main" />
        </div>
      )}
      {isLoadingSmile && (
        <div className="flex items-center justify-center h-svh absolute top-0 left-0 w-full bg-black/50">
          <Loader2Icon className="size-18 animate-spin !text-main" />
        </div>
      )}
    </>
  )
}
