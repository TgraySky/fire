import { create } from 'zustand'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://xyjbkfsxzbukczzpiiur.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5amJrZnN4emJ1a2N6enBpaXVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3ODgzNjYsImV4cCI6MjA4OTM2NDM2Nn0.O8mPJpoDneLKXSx3mmyRE6gSnnwqEQ1SVygMQz01rCw'
)

export type Role = '烧酒' | '添柴' | '钓鱼' | '烤鱼' | '画画' | '放音乐'

export const ROLES = [
  { role: '烧酒', emoji: '🍶' }, { role: '添柴', emoji: '🪵' }, { role: '钓鱼', emoji: '🎣' },
  { role: '烤鱼', emoji: '🐟' }, { role: '画画', emoji: '🎨' }, { role: '放音乐', emoji: '🎵' },
]

export const TOPICS = ['星空', '人类生命', '自己']
export const FLAME_COLORS = ['#FF6B35', '#FF8C42', '#FFB347', '#FFE66D', '#FF7F50', '#FF6347']
export const FLAME_NAMES = ['小橘', '小火', '暖阳', '微光', '炭火', '焰心', '赤羽', '流火', '晨曦', '余烬', '星火', '暖风']
export const DRIFT_BOTTLES = ['考研失败了...', '今天是她离开的第一年', '35岁了还在追梦', '刚辞掉工作', '深夜EMO', '想念小时候']

export interface User { id: string; name: string; flameColor: string; role?: Role; isBot?: boolean }
export interface Message { id: string; userId: string; userName: string; flameColor: string; role?: Role; content: string; timestamp: Date }
export interface BonfireState { fireLevel: number; wineTemp: number; hasFish: boolean; bottleMessage: string | null; musicTrack: number; isDark: boolean; canvasStrokes: { x: number; y: number; color: string; userId: string }[] }

type Screen = 'lock' | 'entry' | 'matching' | 'bonfire' | 'ended'

interface AppState {
  screen: Screen; setScreen: (s: Screen) => void
  user: User | null; initUser: () => void
  matchingUsers: User[]; isMatched: boolean; currentRoomId: string | null
  selectedRole: Role | null; setSelectedRole: (r: Role | null) => void
  bonfireUsers: User[]; messages: Message[]; currentTopic: string; lastMessageTime: number | null; nextMessageTime: number | null
  startTime: number | null; endReason: string | null
  bonfire: BonfireState
  setFireLevel: (l: number) => void; setWineTemp: (t: number) => void; addFish: () => void; setMusicTrack: (t: number) => void
  addCanvasStroke: (s: { x: number; y: number; color: string }) => void
  findOrCreateRoom: () => Promise<void>; joinRoom: () => Promise<void>
  sendMessage: (c: string) => Promise<void>; rotateTopic: () => void; leaveBonfire: () => void; endBonfire: (r: string) => void
  syncRoom: () => Promise<void>; tick: () => void; botSendMessage: (c: string) => void
}

function assignRoles(users: User[], playerRole?: Role): User[] {
  const roles: Role[] = ['烧酒', '添柴', '钓鱼', '烤鱼', '画画', '放音乐']
  if (playerRole) {
    const idx = roles.indexOf(playerRole)
    roles.splice(idx, 1)
    const shuffled = [...roles].sort(() => Math.random() - 0.5)
    return users.map((u, i) => ({ ...u, role: i === 0 ? playerRole : shuffled[i - 1] }))
  }
  return users.map((u, i) => ({ ...u, role: roles[i] }))
}

export const useAppStore = create<AppState>((set, get) => ({
  screen: 'entry', setScreen: s => set({ screen: s }),
  
  user: null,
  initUser: () => {
    const newUser = { 
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, 
      name: FLAME_NAMES[Math.floor(Math.random() * FLAME_NAMES.length)], 
      flameColor: FLAME_COLORS[Math.floor(Math.random() * FLAME_COLORS.length)] 
    }
    set({ user: newUser, screen: 'matching', matchingUsers: [], isMatched: false, currentRoomId: null })
  },
  
  matchingUsers: [], isMatched: false, currentRoomId: null,
  selectedRole: null, setSelectedRole: r => set({ selectedRole: r }),
  
  bonfireUsers: [], messages: [], currentTopic: TOPICS[0], lastMessageTime: null, nextMessageTime: null,
  startTime: null, endReason: null,
  
  bonfire: { fireLevel: 50, wineTemp: 50, hasFish: false, bottleMessage: null, musicTrack: 0, isDark: false, canvasStrokes: [] },
  
  setFireLevel: l => {
    const clamped = Math.max(0, Math.min(100, l))
    set({ bonfire: { ...get().bonfire, fireLevel: clamped, isDark: clamped < 20 } })
  },
  setWineTemp: t => set({ bonfire: { ...get().bonfire, wineTemp: Math.max(0, Math.min(100, t)) } }),
  addFish: () => {
    const hasFish = Math.random() > 0.5
    set({ bonfire: { ...get().bonfire, hasFish, bottleMessage: hasFish ? null : DRIFT_BOTTLES[Math.floor(Math.random() * DRIFT_BOTTLES.length)] } })
  },
  setMusicTrack: t => set({ bonfire: { ...get().bonfire, musicTrack: t } }),
  addCanvasStroke: s => {
    const { user } = get()
    if (!user) return
    set({ bonfire: { ...get().bonfire, canvasStrokes: [...get().bonfire.canvasStrokes, { ...s, userId: user.id }] } })
  },
  
  findOrCreateRoom: async () => {
    const { user, selectedRole } = get()
    if (!user) return
    
    console.log('[Bonfire] findOrCreateRoom called, user:', user.name)
    
    try {
      // 查找等待中的房间
      console.log('[Bonfire] Searching for waiting rooms...')
      const { data: rooms, error: roomsError } = await supabase.from('rooms').select('id').eq('status', 'waiting').limit(1)
      if (roomsError) console.error('[Bonfire] Error fetching rooms:', roomsError)
      
      let roomId = rooms?.[0]?.id
      
      if (!roomId) {
        // 创建新房间
        console.log('[Bonfire] Creating new room...')
        const { data: newRoom, error: createError } = await supabase.from('rooms').insert({ status: 'waiting' }).select('id').single()
        if (createError) console.error('[Bonfire] Error creating room:', createError)
        roomId = newRoom?.id
        console.log('[Bonfire] New room created:', roomId)
      } else {
        console.log('[Bonfire] Found existing room:', roomId)
      }
      
      if (roomId) {
        // 加入房间
        console.log('[Bonfire] Joining room:', roomId, 'as', user.name)
        const { error: joinError } = await supabase.from('participants').insert({ 
          room_id: roomId, 
          user_id: user.id,
          user_name: user.name,
          flame_color: user.flameColor,
          role_name: selectedRole || '添柴'
        })
        if (joinError) console.error('[Bonfire] Error joining room:', joinError)
        
        set({ currentRoomId: roomId, matchingUsers: [user] })
        
        // 轮询等待其他玩家 (在线模式 - 等待真正的6人)
        const poll = setInterval(async () => {
          const { data: participants } = await supabase.from('participants').select('*').eq('room_id', roomId)
          if (participants && participants.length >= 6) {
            clearInterval(poll)
            // 获取所有真实参与者
            const realUsers = participants.map((p: any) => ({
              id: p.user_id,
              name: p.user_name,
              flameColor: p.flame_color,
              role: p.role_name as Role,
            }))
            set({ matchingUsers: realUsers, isMatched: true })
          }
        }, 2000)
      }
    } catch (e) {
      console.error('Room error:', e)
      // 回退到人机模式 (仅在后端错误时)
      const bots = Array.from({ length: 5 }, (_, i) => ({ 
        id: `bot-${i}`, 
        name: FLAME_NAMES[(i + 5) % FLAME_NAMES.length], 
        flameColor: FLAME_COLORS[i % FLAME_COLORS.length], 
        isBot: true 
      }))
      set({ matchingUsers: [user, ...bots], isMatched: true })
    }
  },
  
  joinRoom: async () => {
    const { user, selectedRole, matchingUsers } = get()
    if (!user) return
    
    if (get().currentRoomId) {
      await supabase.from('rooms').update({ status: 'active' }).eq('id', get().currentRoomId)
    }
    
    const allUsers = [user, ...matchingUsers.filter(u => u.isBot)].slice(0, 6)
    const bonfireUsersWithRoles = assignRoles(allUsers, selectedRole || undefined)
    
    set({
      screen: 'bonfire', bonfireUsers: bonfireUsersWithRoles, messages: [],
      currentTopic: TOPICS[Math.floor(Math.random() * TOPICS.length)],
      lastMessageTime: null, nextMessageTime: null, startTime: Date.now(), endReason: null,
      bonfire: { fireLevel: 50, wineTemp: 50, hasFish: false, bottleMessage: null, musicTrack: 0, isDark: false, canvasStrokes: [] }
    })
  },
  
  sendMessage: async c => {
    const { user, currentRoomId, currentTopic } = get()
    if (!user) return
    
    console.log('[Bonfire] Sending message to room:', currentRoomId, 'content:', c)
    
    const msg: Message = { id: `msg-${Date.now()}`, userId: user.id, userName: user.name, flameColor: user.flameColor, role: user.role, content: c, timestamp: new Date() }
    set(s => ({ messages: [...s.messages, msg], lastMessageTime: Date.now(), nextMessageTime: Date.now() + 300000 }))
    
    if (currentRoomId) {
      const { error } = await supabase.from('messages').insert({ 
        room_id: currentRoomId, 
        user_id: user.id,
        user_name: user.name,
        flame_color: user.flameColor,
        role_name: user.role,
        content: c,
        topic: currentTopic
      })
      if (error) console.error('[Bonfire] Error sending message:', error)
      else console.log('[Bonfire] Message saved to Supabase')
    }
  },
  
  rotateTopic: () => {
    const { currentTopic } = get()
    set({ currentTopic: TOPICS.filter(t => t !== currentTopic)[Math.floor(Math.random() * 2)] })
  },
  
  endBonfire: r => {
    const { currentRoomId } = get()
    if (currentRoomId) supabase.from('rooms').update({ status: 'ended' }).eq('id', currentRoomId)
    set({ screen: 'ended', endReason: r })
  },
  
  leaveBonfire: () => set({ screen: 'entry', user: null, bonfireUsers: [], messages: [], matchingUsers: [], isMatched: false, selectedRole: null, startTime: null, endReason: null, currentRoomId: null }),
  
  syncRoom: async () => {},
  
  botSendMessage: c => {
    const { bonfireUsers } = get()
    if (bonfireUsers.length === 0) return
    const bot = bonfireUsers[Math.floor(Math.random() * bonfireUsers.length)]
    set(s => ({ messages: [...s.messages, { id: `msg-${Date.now()}`, userId: bot.id, userName: bot.name, flameColor: bot.flameColor, role: bot.role, content: c, timestamp: new Date() }] }))
  },
  
  tick: () => {
    const { bonfire, screen, startTime } = get()
    if (screen !== 'bonfire') return
    if (startTime && Date.now() - startTime > 1800000) { get().endBonfire('时间到'); return }
    if (bonfire.fireLevel > 0) get().setFireLevel(bonfire.fireLevel - 0.3)
    if (bonfire.fireLevel <= 0) { get().endBonfire('篝火已熄灭'); return }
    if (Math.random() < 0.08) get().botSendMessage(['今天的星空真美啊', '我最近在想一些事...', '这首歌让我想起小时候', '深夜最容易胡思乱想了'][Math.floor(Math.random() * 4)])
  },
}))
