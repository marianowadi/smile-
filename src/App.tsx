import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './App.css'
import { HomePage } from './components/HomePage'
import { Leaderboard } from './components/Leaderboard'
import { Challenge } from './components/Challenge'
import { Layout } from './components/Layout'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/:challengeId?" element={<HomePage />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/challenge" element={<Challenge />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App
