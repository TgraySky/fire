import { useState, useEffect, useRef } from 'react'
import { useAppStore, ROLES } from '../store'

function generateStars(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 60,
    size: Math.random() * 2 + 1,
    duration: Math.random() * 3 + 2,
    minOpacity: Math.random() * 0.3 + 0.2,
  }))
}

function Stars() {
  const [stars] = useState(() => generateStars(100))
  
  return (
    <div className="stars">
      {stars.map(star => (
        <div
          key={star.id}
          className="star"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: star.size,
            height: star.size,
            '--duration': `${star.duration}s`,
            '--min-opacity': star.minOpacity,
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}

// 🍶 烧酒 - 温控师
function WineTask() {
  const { setWineTemp, requestFireDelta } = useAppStore()
  const [heat, setHeat] = useState(50)
  
  useEffect(() => {
    const timer = setInterval(() => {
      if (Math.abs(heat - 50) < 20) {
        requestFireDelta(0.5)
      } else {
        requestFireDelta(-0.3)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [heat, requestFireDelta])
  
  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const x = clientX - rect.left
    const percent = Math.max(0, Math.min(100, (x / rect.width) * 100))
    setHeat(percent)
    setWineTemp(percent)
  }
  
  const isGoodTemp = Math.abs(heat - 50) < 20
  
  return (
    <div className="task-panel">
      <div className="task-title">🍶 温酒师 - 滑动保持温度</div>
      <div className="wine-container" onMouseMove={handleMove} onTouchMove={handleMove}>
        <div className="wine-pot">🍶</div>
        <div className="fire-indicator" style={{ height: `${heat}%`, background: isGoodTemp ? 'linear-gradient(to top, #FF6B35, #FFE66D)' : heat > 70 ? '#ff4444' : '#4488ff', opacity: isGoodTemp ? 1 : 0.6 }} />
        <div className="heat-text" style={{ color: isGoodTemp ? '#FFE66D' : '#fff' }}>{Math.round(heat)}°C {isGoodTemp ? '✓' : '!'}</div>
      </div>
      <div className="task-hint">{isGoodTemp ? '温度适中，火势稳定!' : heat > 70 ? '太烫了!' : '太凉了!'}</div>
    </div>
  )
}

// 🪵 添柴 - 守火人
function WoodTask() {
  const { bonfire, requestFireDelta } = useAppStore()
  const [woodCount, setWoodCount] = useState(5)
  const [lastClickTime, setLastClickTime] = useState(0)
  const [combo, setCombo] = useState(0)
  
  useEffect(() => {
    const timer = setInterval(() => {
      if (woodCount > 0) requestFireDelta(-0.2 * (6 - woodCount))
      else requestFireDelta(-1)
    }, 1000)
    return () => clearInterval(timer)
  }, [woodCount, requestFireDelta])
  
  const addWood = () => {
    const now = Date.now()
    const rhythm = now - lastClickTime
    if (rhythm > 300 && rhythm < 1000) setCombo(c => c + 1)
    else setCombo(0)
    setWoodCount(prev => Math.min(10, prev + 1))
    const bonus = combo > 3 ? 5 : 2
    requestFireDelta(bonus)
    setLastClickTime(now)
  }
  
  return (
    <div className="task-panel">
      <div className="task-title">🪵 守火人 - 节奏点击添柴</div>
      <div className="wood-container" onClick={addWood}>
        <div className="wood-count">{woodCount}</div>
        <div className="wood-label">柴火</div>
        {combo > 3 && <div className="combo-indicator">🔥 连击 x{combo}!</div>}
      </div>
      <div className={`fire-status ${bonfire.fireLevel > 60 ? 'good' : bonfire.fireLevel > 20 ? 'warning' : 'danger'}`}>🔥 {Math.round(bonfire.fireLevel)}% {bonfire.fireLevel > 60 ? '旺盛' : '减弱...'}</div>
    </div>
  )
}

// 🎣 钓鱼 - 内容官
function FishTask() {
  const { bonfire, addFish } = useAppStore()
  const [state, setState] = useState<'waiting' | 'biting'>('waiting')
  
  useEffect(() => {
    if (state !== 'waiting') return
    const randomBite = setInterval(() => {
      if (Math.random() < 0.2) { setState('biting'); if (navigator.vibrate) navigator.vibrate([100, 50, 100]) }
    }, 3000)
    return () => clearInterval(randomBite)
  }, [state])
  
  useEffect(() => {
    if (state === 'biting') {
      const timer = setTimeout(() => { addFish(); setState('waiting') }, 2500)
      return () => clearTimeout(timer)
    }
  }, [state])
  
  const handleCatch = () => { if (state === 'biting') { addFish(); setState('waiting') } }
  
  if (bonfire.hasFish) return (
    <div className="task-panel"><div className="task-title">🎣 收获!</div><div className="fish-container caught"><div className="fish-state">🐟 钓到鱼了!</div></div></div>
  )
  
  return (
    <div className="task-panel">
      <div className="task-title">🎣 内容官 - 震动提竿</div>
      <div className={`fish-container ${state}`} onClick={handleCatch}><div className="fish-state">{state === 'waiting' ? '等待中...' : '🐟 有鱼咬钩!'}</div></div>
      <div className="task-hint">{state === 'biting' ? '快点击!' : '耐心等待'}</div>
    </div>
  )
}

// 🐟 烤鱼 - 转化
function GrillTask() {
  const { bonfire } = useAppStore()
  const [cooked, setCooked] = useState(0)
  const [flipped, setFlipped] = useState(false)
  
  if (!bonfire.hasFish) return (
    <div className="task-panel"><div className="task-title">🐟 等待食材</div><div className="grill-container disabled"><div className="waiting-text">等待钓鱼人带来收获...</div></div></div>
  )
  
  useEffect(() => {
    if (flipped && bonfire.fireLevel > 20) { const timer = setInterval(() => setCooked(p => Math.min(100, p + 3)), 500); return () => clearInterval(timer) }
  }, [flipped, bonfire.fireLevel])
  
  return (
    <div className="task-panel">
      <div className="task-title">🐟 转化 - 点击翻转</div>
      <div className="grill-container" onClick={() => setFlipped(!flipped)}>
        <div className="fish-grill">{cooked === 0 ? '🐟' : cooked < 50 ? '🐟 (生)' : cooked < 100 ? '🐟 (半熟)' : '🍖 完成!'}</div>
        <div className="grill-bar"><div className="grill-fill" style={{ width: `${cooked}%` }} /></div>
        <div>{cooked}%</div>
      </div>
      <div className="task-hint">{flipped ? '翻面!' : '点击开始烤'}</div>
    </div>
  )
}

// 🎨 画画 - 共享画板 (Canvas实现流畅线条)
function PaintTask() {
  const { bonfire, addCanvasStroke, user } = useAppStore()
  const bonfireUsers = useAppStore(s => s.bonfireUsers)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const lastPosRef = useRef<{x: number, y: number} | null>(null)
  
  const myRole = bonfireUsers.find(u => u.id === user?.id)?.role
  const canDraw = myRole === '画画'
  
  // 使用Canvas绘制所有笔画
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    if (bonfire.canvasStrokes.length === 0) return
    
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 10
    
    let currentColor = bonfire.canvasStrokes[0].color
    ctx.strokeStyle = currentColor
    ctx.beginPath()
    ctx.moveTo(bonfire.canvasStrokes[0].x * canvas.width / 100, bonfire.canvasStrokes[0].y * canvas.height / 100)
    
    for (let i = 1; i < bonfire.canvasStrokes.length; i++) {
      const s = bonfire.canvasStrokes[i]
      if (s.color !== currentColor) {
        ctx.stroke()
        ctx.beginPath()
        ctx.strokeStyle = s.color
        currentColor = s.color
      }
      ctx.lineTo(s.x * canvas.width / 100, s.y * canvas.height / 100)
    }
    ctx.stroke()
  }, [bonfire.canvasStrokes])
  
  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return null
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY
    return { x: ((clientX - rect.left) / rect.width) * 100, y: ((clientY - rect.top) / rect.height) * 100 }
  }
  
  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (!canDraw) return
    e.preventDefault()
    setIsDrawing(true)
    const pos = getPos(e)
    lastPosRef.current = pos
    if (pos) addCanvasStroke({ ...pos, color: '#FF6B35' })
  }
  
  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !lastPosRef.current || !canDraw) return
    e.preventDefault()
    const pos = getPos(e)
    if (!pos) return
    addCanvasStroke({ ...pos, color: '#FF6B35' })
    lastPosRef.current = pos
  }
  
  const handleEnd = () => { setIsDrawing(false); lastPosRef.current = null }
  
  return (
    <div className="task-panel">
      <div className="task-title">🎨 {canDraw ? '记录者 - 共绘' : '大家共享的画板'}</div>
      {!canDraw && <div className="paint-role-hint">只有画画角色可以绘画</div>}
      <canvas ref={canvasRef} width={300} height={150} className={`paint-canvas ${canDraw ? 'can-draw' : ''}`}
        onMouseDown={handleStart} onMouseMove={handleMove} onMouseUp={handleEnd} onMouseLeave={handleEnd}
        onTouchStart={handleStart} onTouchMove={handleMove} onTouchEnd={handleEnd} />
      <div className="stroke-count">{bonfire.canvasStrokes.length} 笔</div>
    </div>
  )
}

// 🎵 放音乐 - 氛围官
function MusicTask() {
  const { bonfire, setMusicTrack } = useAppStore()
  const audioContextRef = useRef<AudioContext | null>(null)
  const oscillatorRef = useRef<OscillatorNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const audioElementRef = useRef<HTMLAudioElement | null>(null)
  
  // 默认音轨
  const defaultTracks = [
    { name: '雨声', emoji: '🌧️', freq: 200, color: '#4A90D9' },
    { name: '虫鸣', emoji: '🦗', freq: 800, color: '#7CB342' },
    { name: '轻音乐', emoji: '🎵', freq: 440, color: '#9C27B0' },
    { name: '篝火', emoji: '🔥', freq: 120, color: '#FF5722' }
  ]
  
  const [customMusic, setCustomMusic] = useState<string[]>([])
  const [showUpload, setShowUpload] = useState(false)
  
  useEffect(() => {
    return () => {
      if (oscillatorRef.current) oscillatorRef.current.stop()
      if (audioContextRef.current) audioContextRef.current.close()
      if (audioElementRef.current) audioElementRef.current.pause()
    }
  }, [])
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    
    const newMusic: string[] = []
    Array.from(files).forEach(file => {
      const url = URL.createObjectURL(file)
      newMusic.push(url)
    })
    setCustomMusic([...customMusic, ...newMusic])
  }
  
  const handleTrackChange = (index: number, isCustom: boolean = false) => {
    // Stop previous sound
    if (oscillatorRef.current) {
      oscillatorRef.current.stop()
      oscillatorRef.current = null
    }
    if (audioElementRef.current) {
      audioElementRef.current.pause()
      audioElementRef.current = null
    }
    
    if (isCustom && customMusic[index]) {
      // Play custom music
      const audio = new Audio(customMusic[index])
      audio.loop = true
      audio.volume = 0.5
      audio.play().catch(() => {})
      audioElementRef.current = audio
      setMusicTrack(-1) // Mark as custom
    } else {
      // Play generated ambient sound
      const track = defaultTracks[index]
      setMusicTrack(index)
      
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
      }
      
      const ctx = audioContextRef.current
      if (ctx.state === 'suspended') ctx.resume()
      
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()
      
      oscillator.type = 'sine'
      oscillator.frequency.value = track.freq
      
      const lfo = ctx.createOscillator()
      const lfoGain = ctx.createGain()
      lfo.frequency.value = 0.5 + Math.random() * 2
      lfoGain.gain.value = 20
      lfo.connect(lfoGain)
      lfoGain.connect(oscillator.frequency)
      lfo.start()
      
      gainNode.gain.value = 0.05
      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)
      oscillator.start()
      
      oscillatorRef.current = oscillator
      gainNodeRef.current = gainNode
    }
  }
  
  return (
    <div className="task-panel">
      <div className="task-title">🎵 氛围官 - 选择背景音</div>
      <div className="music-container">
        <div className="now-playing">
          {bonfire.musicTrack >= 0 
            ? `${defaultTracks[bonfire.musicTrack].emoji} ${defaultTracks[bonfire.musicTrack].name}`
            : '🎶 自定义音乐'}
        </div>
        
        <div className="track-section">
          <div className="track-label">🌿 环境音</div>
          <div className="track-list">
            {defaultTracks.map((t, i) => (
              <button 
                key={i} 
                className={`track-btn ${bonfire.musicTrack === i ? 'active' : ''}`}
                style={{ '--track-color': t.color } as React.CSSProperties}
                onClick={() => handleTrackChange(i, false)}
              >
                {t.emoji} {t.name}
              </button>
            ))}
          </div>
        </div>
        
        <div className="track-section">
          <div className="track-label">📁 我的音乐</div>
          <button className="upload-btn" onClick={() => setShowUpload(!showUpload)}>
            + 添加音乐
          </button>
          
          {showUpload && (
            <input 
              type="file" 
              accept="audio/*" 
              multiple 
              onChange={handleFileUpload}
              className="file-input"
            />
          )}
          
          {customMusic.length > 0 && (
            <div className="track-list">
              {customMusic.map((url, i) => (
                <button 
                  key={i} 
                  className={`track-btn ${bonfire.musicTrack === -1 && i === customMusic.indexOf(url) ? 'active' : ''}`}
                  onClick={() => handleTrackChange(i, true)}
                >
                  🎵 自定义 {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Fire level indicator
function FireLevelIndicator() {
  const { bonfire } = useAppStore()
  return (
    <div className="fire-level-bar">
      <span>🔥</span>
      <div className="fire-level-track"><div className="fire-level-fill" style={{ width: `${bonfire.fireLevel}%`, background: bonfire.fireLevel > 60 ? '#FF6B35' : bonfire.fireLevel > 20 ? '#FFB347' : '#444' }} /></div>
      <span>{Math.round(bonfire.fireLevel)}%</span>
    </div>
  )
}

// Render task based on role
function RoleTask() {
  const { user, bonfireUsers } = useAppStore()
  const myRole = bonfireUsers.find(u => u.id === user?.id)?.role
  switch (myRole) {
    case '烧酒': return <WineTask />
    case '添柴': return <WoodTask />
    case '钓鱼': return <FishTask />
    case '烤鱼': return <GrillTask />
    case '画画': return <PaintTask />
    case '放音乐': return <MusicTask />
    default: return null
  }
}

export function BonfireRoom() {
  const { user, bonfireUsers, messages, currentTopic, myNextMessageTime, sendMessage, bonfire, tick } = useAppStore()
  const [inputValue, setInputValue] = useState('')
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => { const timer = setInterval(tick, 2000); return () => clearInterval(timer) }, [tick])
  useEffect(() => { if (!myNextMessageTime) { setCooldownRemaining(0); return } const interval = setInterval(() => { const remaining = Math.max(0, myNextMessageTime - Date.now()); setCooldownRemaining(Math.ceil(remaining / 1000)) }, 1000); return () => clearInterval(interval) }, [myNextMessageTime])
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])
  
  const handleSend = () => { if (!inputValue.trim() || cooldownRemaining > 0) return; sendMessage(inputValue.trim()); setInputValue('') }
  const myRole = bonfireUsers.find(u => u.id === user?.id)?.role
  const isDark = bonfire.fireLevel < 20
  
  return (
    <div className={`screen bonfire-room ${isDark ? 'dark-mode' : ''}`}>
      <Stars />
      <div className="bonfire-header">
        <div className="bonfire-visual">🔥</div>
        <h1 className="bonfire-title">篝火已点燃</h1>
        <FireLevelIndicator />
        <div className="topic-display"><div className="topic-label">本期话题</div><div className="topic-text">{currentTopic}</div></div>
      </div>
      <div className="roles-display">
        {bonfireUsers.map(u => <div key={u.id} className={`role-badge ${u.id === user?.id ? 'my-role' : ''}`}><span>🔥</span><span>{u.name}</span>{u.role && <span>{ROLES.find(r => r.role === u.role)?.emoji}</span>}</div>)}
      </div>
      {myRole && <div className="my-task-section"><div className="my-task-title">我的任务: {ROLES.find(r => r.role === myRole)?.emoji} {myRole}</div>{myRole !== '画画' && <RoleTask />}</div>}
      <PaintTask />
      <div className="messages-container">
        {messages.length === 0 ? <div className="empty-state"><p>围坐在篝火旁...</p><p>聊聊 {currentTopic} 吧</p></div> : messages.map(msg => <div key={msg.id} className={`message ${msg.userId === user?.id ? 'my-message' : ''}`}><div className="message-header"><span style={{ color: msg.flameColor }}>🔥</span><span className="message-name">{msg.userName}</span>{msg.role && <span className="message-role">{ROLES.find(r => r.role === msg.role)?.emoji}</span>}</div><div className="message-content">{msg.content}</div><div className="message-time">{msg.timestamp.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</div></div>)}
        <div ref={messagesEndRef} />
      </div>
      <div className="input-area">
        {cooldownRemaining > 0 ? <div className="cooldown-info">你还需要等待 <span className="cooldown-timer">{cooldownRemaining}</span> 秒</div> : <div className="cooldown-info" style={{ color: 'var(--accent)' }}>话题: {currentTopic}</div>}
        <div className="message-input-wrapper">
          <input type="text" className="message-input" placeholder={cooldownRemaining > 0 ? "休息..." : "这一刻，你想对星空/生命/自己说什么？"} value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyPress={(e) => { if (e.key === 'Enter') handleSend() }} disabled={cooldownRemaining > 0} />
          <button className="send-btn" onClick={handleSend} disabled={!inputValue.trim() || cooldownRemaining > 0}>➤</button>
        </div>
      </div>
    </div>
  )
}
