import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { useState } from 'react'
import { supabase } from '@/supabaseClient'

export const Login = ({ onExit }: { onExit: () => void }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      console.error(error)
    }

    if (data) {
      onExit()
    }
  }

  return (
    <Card className="w-1/3 bg-white absolute -bottom-55 right-0" onMouseLeave={onExit}>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <Input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          <Button className="bg-main" variant="neutral" type="submit">
            Log in
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
