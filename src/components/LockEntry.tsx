import { useEffect, useState } from 'react'
import { useAppStore } from '../store'

function generateStars(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i, left: Math.random() * 100, top: Math.random() * 60,
    size: Math.random() * 2 + 1, duration: Math.random() * 3 + 2, minOpacity: Math.random() * 0.3 + 0.2,
  }))
}

function Stars() {
  const [stars] = useState(() => generateStars(100))
  return (
    <div className="stars">
      {stars.map(s => (
        <div key={s.id} className="star" style={{
          left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size,
          '--duration': `${s.duration}s`, '--min-opacity': s.minOpacity,
        } as React.CSSProperties} />
      ))}
    </div>
  )
}

export function LockScreen() {
  const setScreen = useAppStore(s => s.setScreen)
  
  useEffect(() => {
    const timer = setInterval(() => setScreen('entry'), 1000)
    return () => clearInterval(timer)
  }, [setScreen])
  
  return (
    <div className="screen lock-screen">
      <Stars />
      <div className="lock-icon">🌙</div>
      <h1 className="lock-title">篝火还未点燃</h1>
      <p className="lock-message">开放时间: 每天下午5点 - 早上8点</p>
    </div>
  )
}

export function EntryScreen() {
  const { initUser, findOrCreateRoom, joinRoom, matchingUsers, isMatched, selectedRole, setSelectedRole } = useAppStore()
  const [step, setStep] = useState<'entry' | 'matching' | 'bot'>('entry')
  
  const handleEnter = async () => {
    initUser()
    setStep('matching')
    // 在线匹配 - 真正等待其他真人，不填充机器人
    await findOrCreateRoom()
  }
  
  const handleBotMode = async () => {
    initUser()
    // 人机模式 - 直接用机器人填充
    const bots = Array.from({ length: 5 }, (_, i) => ({ 
      id: `bot-${i}`, 
      name: ['余烬', '焰心', '赤羽', '流火', '晨曦'][i], 
      flameColor: ['#FF6B35', '#FF8C42', '#FFB347', '#FFE66D', '#FF7F50'][i], 
      isBot: true 
    }))
    useAppStore.setState({ matchingUsers: bots, isMatched: true })
    setStep('bot')
  }
  
  if (step === 'matching' || step === 'bot') {
    return (
      <div className="screen matching-screen">
        <Stars />
        <div className="matching-content">
          <h1 className="matching-title">🔍 寻找篝火伙伴</h1>
          <p className="matching-subtitle">正在匹配6位深夜旅人...</p>
          
          <div className="matching-slots">
            <div className="slot player-slot">
              <span className="slot-flame">🔥</span>
              <span className="slot-name">你</span>
            </div>
            {[0,1,2,3,4].map(i => (
              <div key={i} className={`slot ${matchingUsers[i] ? 'filled' : ''}`}>
                {matchingUsers[i] ? (
                  <>
                    <span className="slot-flame">🔥</span>
                    <span className="slot-name">{matchingUsers[i].name}</span>
                  </>
                ) : (
                  <>
                    <span className="slot-flame empty">?</span>
                    <span className="slot-name">寻找中...</span>
                  </>
                )}
              </div>
            ))}
          </div>
          
          {isMatched ? (
            <div className="matched-notice">
              <h2>🎉 匹配成功!</h2>
              <p>选择你的角色:</p>
              <div className="role-selection">
                {['烧酒','添柴','钓鱼','烤鱼','画画','放音乐'].map(r => (
                  <button key={r} className={`role-btn ${selectedRole === r ? 'selected' : ''}`} onClick={() => setSelectedRole(r as any)}>
                    {r === '烧酒' ? '🍶' : r === '添柴' ? '🪵' : r === '钓鱼' ? '🎣' : r === '烤鱼' ? '🐟' : r === '画画' ? '🎨' : '🎵'} {r}
                  </button>
                ))}
              </div>
              <button className="enter-btn" onClick={joinRoom} disabled={!selectedRole}>加入篝火 🔥</button>
            </div>
          ) : (
            <p style={{color: '#888'}}>已加入 {matchingUsers.length + 1} 人，等待更多旅人加入...</p>
          )}
        </div>
      </div>
    )
  }
  
  return (
    <div className="screen entry-screen">
      <Stars />
      <div className="flame-animation">🔥</div>
      <h1 className="entry-title">篝火</h1>
      <p className="entry-subtitle">深夜灵魂避难所<br/>6人围炉，深度交流</p>
      
      <div className="mode-selection">
        <button className="mode-btn" onClick={handleEnter}>
          ☁️ 在线匹配
        </button>
        <button className="mode-btn bot-mode" onClick={handleBotMode}>
          🤖 人机模式
        </button>
      </div>
    </div>
  )
}
