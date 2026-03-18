import { useAppStore } from './store'
import { LockScreen, EntryScreen } from './components/LockEntry'
import { BonfireRoom } from './components/BonfireRoom'
import { useRef } from 'react'

function EndScreen() {
  const { endReason, bonfireUsers, messages, leaveBonfire } = useAppStore()
  const leaveRef = useRef(leaveBonfire)
  leaveRef.current = leaveBonfire
  
  return (
    <div className="screen end-screen">
      <div className="end-content">
        <div className="end-icon">🌅</div>
        <h1 className="end-title">篝火熄灭</h1>
        <p className="end-reason">{endReason || '今晚的相遇就到这里'}</p>
        
        <div className="end-stats">
          <h3>今晚的回忆</h3>
          <p>参与人数: {bonfireUsers.length}</p>
          <p>消息数: {messages.length}</p>
        </div>
        
        <div className="end-message">
          <p>感谢你来到篝火</p>
          <p>深夜的灵魂在这里相遇</p>
          <p>期待下次再见 👋</p>
        </div>
        
        <button className="enter-btn" onClick={() => leaveRef.current()}>
          回到营地
        </button>
      </div>
    </div>
  )
}

function App() {
  const screen = useAppStore(state => state.screen)
  
  return (
    <div className="app-container">
      {screen === 'lock' && <LockScreen />}
      {(screen === 'entry' || screen === 'matching') && <EntryScreen />}
      {screen === 'bonfire' && <BonfireRoom />}
      {screen === 'ended' && <EndScreen />}
    </div>
  )
}

export default App
