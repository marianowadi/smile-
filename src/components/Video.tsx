import { useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent } from './ui/card'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import { Button } from './ui/button'
import { motion } from 'motion/react'

interface HelpImage {
  url: string
  type: 'dog' | 'cat'
}

export function Video({
  setSmileScore,
  setHasSmiled,
  smileScore,
  onClose,
}: {
  setSmileScore: React.Dispatch<React.SetStateAction<number>>
  setHasSmiled: React.Dispatch<React.SetStateAction<boolean>>
  smileScore: number
  onClose: () => void
}) {
  const [lastVideoTime, setLastVideoTime] = useState(0)
  const [helpImages, setHelpImages] = useState<HelpImage[]>([])
  const [isLoadingHelp, setIsLoadingHelp] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const lastSmileScoreRef = useRef<number>(0)
  const lastHasSmiledRef = useRef<boolean>(false)
  const lastUpdateTimeRef = useRef<number>(0)

  const setup = async () => {
    if (!videoRef.current) return
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
      )
      faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
          delegate: 'GPU',
        },
        outputFaceBlendshapes: true,
        numFaces: 1,
        runningMode: 'VIDEO',
      })
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      videoRef.current.srcObject = stream
      videoRef.current.addEventListener('loadedmetadata', () => {
        predict()
      })
      videoRef.current.addEventListener('loadeddata', () => {
        predict()
      })
    } catch (error) {
      console.error(error)
    }
  }

  const predict = async () => {
    if (!videoRef.current) return
    const nowMs = Date.now()

    // Throttle updates to every 100ms to prevent excessive re-renders
    if (nowMs - lastUpdateTimeRef.current < 100) {
      animationFrameRef.current = requestAnimationFrame(predict)
      return
    }

    if (lastVideoTime !== videoRef.current.currentTime) {
      setLastVideoTime(videoRef.current.currentTime)
      const faceResults = faceLandmarkerRef.current?.detectForVideo(videoRef.current, nowMs)
      if (faceResults && faceResults.faceBlendshapes && faceResults.faceBlendshapes.length > 0) {
        const blendshapes = faceResults.faceBlendshapes[0].categories.map(category => ({
          categoryName: category.categoryName,
          score: category.score,
        }))

        // Extract smile score from blendshapes
        const smileCategory = blendshapes.find(
          cat => cat.categoryName === 'mouthSmileRight' || cat.categoryName === 'mouthSmileLeft',
        )
        if (smileCategory) {
          const newSmileScore = Number(smileCategory.score.toFixed(2))
          const newHasSmiled = smileCategory.score >= 0.8

          // Only update state if there's a meaningful change (0.05 threshold)
          if (Math.abs(newSmileScore - lastSmileScoreRef.current) >= 0.05) {
            setSmileScore(newSmileScore)
            lastSmileScoreRef.current = newSmileScore
          }

          // Only update hasSmiled if it changed
          if (newHasSmiled !== lastHasSmiledRef.current) {
            setHasSmiled(newHasSmiled)
            lastHasSmiledRef.current = newHasSmiled
          }

          lastUpdateTimeRef.current = nowMs
        }
      }
    }
    animationFrameRef.current = requestAnimationFrame(predict)
  }

  // Function to fetch random dog and cat images
  const fetchHelpImages = async () => {
    setIsLoadingHelp(true)
    try {
      // Fetch a random dog image
      const dogResponse = await fetch('https://dog.ceo/api/breeds/image/random')
      const dogData = await dogResponse.json()

      // Fetch a random cat image
      const catResponse = await fetch('https://api.thecatapi.com/v1/images/search')
      const catData = await catResponse.json()

      setHelpImages([
        { url: dogData.message, type: 'dog' },
        { url: catData[0].url, type: 'cat' },
      ])
      setShowHelp(true)
    } catch (error) {
      console.error('Error fetching help images:', error)
    } finally {
      setIsLoadingHelp(false)
    }
  }

  // Function to close help images
  const closeHelp = () => {
    setShowHelp(false)
    setHelpImages([])
  }

  const smileStatus = useMemo(() => {
    if (smileScore < 0.3) return 'neutral'
    if (smileScore < 0.7) return 'slight'
    return 'big'
  }, [smileScore])

  // Enhanced animated smile shape component with Framer Motion
  const SmileIndicator = useMemo(() => {
    return ({ score }: { score: number }) => {
      const fillPercentage = Math.min(score * 100, 100)

      // Get emoji based on smile score
      const getSmileEmoji = () => {
        if (score < 0.2) return '😐' // neutral
        if (score < 0.4) return '🙂' // slight smile
        if (score < 0.6) return '😊' // gentle smile
        if (score < 0.8) return '😄' // big smile
        return '😁' // huge smile
      }

      const currentEmoji = getSmileEmoji()

      return (
        <div className="relative mx-auto mb-4">
          {/* Animated emoji container */}
          <motion.div
            className="w-full h-full flex items-center justify-center"
            animate={{
              scale: smileStatus === 'big' ? [1, 1.2, 1] : 1,
              rotate: smileStatus === 'big' ? [0, -3, 3, 0] : 0,
            }}
            transition={{
              scale: { duration: 0.6, ease: 'easeInOut' },
              rotate: { duration: 0.8, repeat: smileStatus === 'big' ? Infinity : 0 },
            }}
          >
            <motion.div
              className="text-9xl"
              animate={{
                scale: [0.8, 1.1, 1],
                opacity: 1,
              }}
              transition={{
                duration: 0.4,
                ease: 'easeOut',
                scale: {
                  duration: 0.3,
                  ease: 'easeOut',
                },
              }}
            >
              {currentEmoji}
            </motion.div>
          </motion.div>

          {/* Score text below emoji */}
          <motion.div
            className="absolute -bottom-12 left-1/2 transform -translate-x-1/2"
            animate={{
              scale: smileStatus === 'big' ? 1.1 : 1,
              color: smileStatus === 'big' ? '#059669' : '#374151',
            }}
            transition={{ duration: 0.3 }}
          >
            <span className="text-3xl font-bold">{Math.round(fillPercentage)}%</span>
          </motion.div>
        </div>
      )
    }
  }, [smileStatus])

  const cleanup = () => {
    // Stop animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    // Stop camera tracks
    if (videoRef.current) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
      tracks.forEach(track => track.stop())
      videoRef.current.removeEventListener('loadedmetadata', predict)
      videoRef.current.removeEventListener('loadeddata', predict)
      videoRef.current.src = ''
      videoRef.current.srcObject = null
      videoRef.current.pause()
      videoRef.current = null
    }

    // Close MediaPipe face landmarker
    if (faceLandmarkerRef.current) {
      faceLandmarkerRef.current.close()
      faceLandmarkerRef.current = null
    }
  }

  useEffect(() => {
    setup()

    // Cleanup function to stop camera when component unmounts
    return () => {
      cleanup()
    }
  }, [])

  return (
    <>
      <motion.div
        className="space-y-6"
        initial={{ opacity: 0, y: 50 }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.6,
          ease: 'easeOut',
          staggerChildren: 0.1,
        }}
      >
        {/* First row: Video and Smile Score */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {/* Video card */}
          <Card className="bg-main p-8 w-full">
            <video ref={videoRef} autoPlay muted className="w-full h-[320px]" />
          </Card>

          <Card className="bg-white p-8 h-full">
            <CardContent className="flex flex-col items-center min-h-[320px]">
              <h1 className="text-4xl font-bold mb-4">Smile Score</h1>
              <SmileIndicator score={smileScore} />

              {/* Help button */}
              <div className="flex gap-4 mt-auto items-center">
                <Button className="" variant="neutral" onClick={fetchHelpImages} disabled={isLoadingHelp}>
                  {isLoadingHelp ? 'Loading...' : '🐕🐱 Need Help Smiling?'}
                </Button>

                <Button
                  variant="neutral"
                  onClick={() => {
                    cleanup()
                    onClose()
                  }}
                >
                  Close Camera
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Second row: Help Images */}
        {showHelp && helpImages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card className="bg-white p-6">
              <CardContent>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-2xl font-bold">🐕🐱 Here's some help to make you smile!</h2>
                  <Button variant="neutral" size="sm" onClick={closeHelp} className="text-lg">
                    ✕
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {helpImages.map((image, index) => (
                    <motion.div
                      key={index}
                      className="relative"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.2 }}
                    >
                      <img
                        src={image.url}
                        alt={`Cute ${image.type}`}
                        className="w-full h-64 object-cover rounded-lg shadow-lg"
                        onError={e => {
                          const target = e.target as HTMLImageElement
                          target.src = `https://via.placeholder.com/400x300/FF6B6B/FFFFFF?text=Cute+${
                            image.type.charAt(0).toUpperCase() + image.type.slice(1)
                          }`
                        }}
                      />
                      <div className="absolute bottom-2 left-2 bg-white bg-opacity-90 px-3 py-1 rounded-full">
                        <span className="text-sm font-semibold">
                          {image.type === 'dog' ? '🐕' : '🐱'} Cute {image.type}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-4 text-center">
                  <p className="text-gray-600 mb-4">
                    Look at these adorable pets! They should help bring a smile to your face 😊
                  </p>
                  <Button variant="default" onClick={closeHelp} className="mr-2">
                    Thanks! I'm Smiling Now 😄
                  </Button>
                  <Button variant="neutral" onClick={fetchHelpImages} disabled={isLoadingHelp}>
                    {isLoadingHelp ? 'Loading More...' : 'Show More Pets 🐾'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </motion.div>
    </>
  )
}
