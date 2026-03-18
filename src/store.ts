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
  bonfireUsers: User[]; messages: Message[]; currentTopic: string
  lastMessageTime: number | null
  myNextMessageTime: number | null
  topicNextRotateAt: number | null
  startTime: number | null; endReason: string | null
  leaderId: string | null
  bonfire: BonfireState
  setFireLevel: (l: number) => void
  setWineTemp: (t: number) => void
  addFish: () => Promise<void>
  setMusicTrack: (t: number) => void
  addCanvasStroke: (s: { x: number; y: number; color: string }) => void
  requestFireDelta: (delta: number) => void
  findOrCreateRoom: () => Promise<void>; joinRoom: () => Promise<void>
  sendMessage: (c: string) => Promise<void>; rotateTopic: () => void; leaveBonfire: () => void; endBonfire: (r: string) => void
  syncRoom: () => Promise<void>
  startRoomSync: (roomId: string) => Promise<void>
  stopRoomSync: () => void
  tick: () => void
  botSendMessage: (c: string) => void
  roomChannel: any
}

const EVENT_PREFIX = '[[event]]'
type RoomEvent =
  | { type: 'fish_result'; hasFish: boolean; bottleMessage: string | null }
  | { type: 'fire_delta'; delta: number }
  | { type: 'set_fire_level'; fireLevel: number }
  | { type: 'set_wine_temp'; wineTemp: number }
  | { type: 'set_music_track'; musicTrack: number } // only default tracks (>=0); custom (-1) is local-only
  | { type: 'canvas_stroke'; stroke: { x: number; y: number; color: string; userId: string } }
  | { type: 'set_topic'; topic: string }
  | { type: 'set_topic_rotate_at'; topicNextRotateAt: number }

function encodeEvent(e: RoomEvent) {
  return `${EVENT_PREFIX}${JSON.stringify(e)}`
}

function tryDecodeEvent(content: string): RoomEvent | null {
  if (!content.startsWith(EVENT_PREFIX)) return null
  try {
    return JSON.parse(content.slice(EVENT_PREFIX.length))
  } catch {
    return null
  }
}

function applyRoomEvent(e: RoomEvent, setState: (partial: any) => void, getState: () => AppState) {
  if (e.type === 'fish_result') {
    const cur = getState().bonfire
    setState({ bonfire: { ...cur, hasFish: e.hasFish, bottleMessage: e.bottleMessage } })
  }
  if (e.type === 'set_topic') {
    setState({ currentTopic: e.topic })
  }
  if (e.type === 'set_topic_rotate_at') {
    setState({ topicNextRotateAt: e.topicNextRotateAt })
  }
  if (e.type === 'set_fire_level') {
    const cur = getState().bonfire
    setState({ bonfire: { ...cur, fireLevel: e.fireLevel, isDark: e.fireLevel < 20 } })
  }
  if (e.type === 'set_wine_temp') {
    const cur = getState().bonfire
    setState({ bonfire: { ...cur, wineTemp: e.wineTemp } })
  }
  if (e.type === 'set_music_track') {
    const cur = getState().bonfire
    setState({ bonfire: { ...cur, musicTrack: e.musicTrack } })
  }
  if (e.type === 'canvas_stroke') {
    const cur = getState().bonfire
    setState({ bonfire: { ...cur, canvasStrokes: [...cur.canvasStrokes, e.stroke] } })
  }
}

let lastFireBroadcastAt = 0
let lastWineBroadcastAt = 0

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
    const uuid =
      (globalThis.crypto && 'randomUUID' in globalThis.crypto
        ? (globalThis.crypto as Crypto).randomUUID()
        : `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`)
    const newUser = { 
      id: uuid, 
      name: FLAME_NAMES[Math.floor(Math.random() * FLAME_NAMES.length)], 
      flameColor: FLAME_COLORS[Math.floor(Math.random() * FLAME_COLORS.length)] 
    }
    set({ user: newUser, screen: 'matching', matchingUsers: [], isMatched: false, currentRoomId: null })
  },
  
  matchingUsers: [], isMatched: false, currentRoomId: null,
  selectedRole: null, setSelectedRole: r => set({ selectedRole: r }),
  
  bonfireUsers: [],
  messages: [],
  currentTopic: TOPICS[0],
  lastMessageTime: null,
  myNextMessageTime: null,
  topicNextRotateAt: null,
  startTime: null, endReason: null,
  leaderId: null,
  
  bonfire: { fireLevel: 50, wineTemp: 50, hasFish: false, bottleMessage: null, musicTrack: 0, isDark: false, canvasStrokes: [] },
  roomChannel: null,
  
  setFireLevel: l => {
    const clamped = Math.max(0, Math.min(100, l))
    set({ bonfire: { ...get().bonfire, fireLevel: clamped, isDark: clamped < 20 } })

    const roomId = get().currentRoomId
    const user = get().user
    const now = Date.now()
    // 节流：避免频繁同步刷屏
    if (roomId && user && now - lastFireBroadcastAt > 800) {
      // 在线模式：火势只能由 leader 广播最终值，避免多端漂移
      if (get().leaderId && get().leaderId === user.id) {
        lastFireBroadcastAt = now
        const content = encodeEvent({ type: 'set_fire_level', fireLevel: clamped })
        supabase.from('messages').insert({
          room_id: roomId,
          user_id: user.id,
          user_name: user.name,
          flame_color: user.flameColor,
          role_name: user.role,
          content,
          topic: get().currentTopic,
        })
      }
    }
  },
  setWineTemp: t => {
    const clamped = Math.max(0, Math.min(100, t))
    set({ bonfire: { ...get().bonfire, wineTemp: clamped } })

    const roomId = get().currentRoomId
    const user = get().user
    const now = Date.now()
    if (roomId && user && now - lastWineBroadcastAt > 800) {
      lastWineBroadcastAt = now
      const content = encodeEvent({ type: 'set_wine_temp', wineTemp: clamped })
      supabase.from('messages').insert({
        room_id: roomId,
        user_id: user.id,
        user_name: user.name,
        flame_color: user.flameColor,
        role_name: user.role,
        content,
        topic: get().currentTopic,
      })
    }
  },
  addFish: async () => {
    const hasFish = Math.random() > 0.5
    const bottleMessage = hasFish ? null : DRIFT_BOTTLES[Math.floor(Math.random() * DRIFT_BOTTLES.length)]
    set({ bonfire: { ...get().bonfire, hasFish, bottleMessage } })

    const roomId = get().currentRoomId
    const user = get().user
    if (!roomId || !user) return

    // 广播“钓鱼结果”给房间内其他人（走 messages realtime），并在 UI 中隐藏
    const content = encodeEvent({ type: 'fish_result', hasFish, bottleMessage })
    await supabase.from('messages').insert({
      room_id: roomId,
      user_id: user.id,
      user_name: user.name,
      flame_color: user.flameColor,
      role_name: user.role,
      content,
      topic: get().currentTopic,
    })
  },
  setMusicTrack: t => {
    set({ bonfire: { ...get().bonfire, musicTrack: t } })
    // 自定义音乐（-1）每个人本地文件不同，不做同步
    if (t < 0) return
    const roomId = get().currentRoomId
    const user = get().user
    if (!roomId || !user) return
    const content = encodeEvent({ type: 'set_music_track', musicTrack: t })
    supabase.from('messages').insert({
      room_id: roomId,
      user_id: user.id,
      user_name: user.name,
      flame_color: user.flameColor,
      role_name: user.role,
      content,
      topic: get().currentTopic,
    })
  },
  addCanvasStroke: s => {
    const { user } = get()
    if (!user) return
    const stroke = { ...s, userId: user.id }
    set({ bonfire: { ...get().bonfire, canvasStrokes: [...get().bonfire.canvasStrokes, stroke] } })

    const roomId = get().currentRoomId
    if (!roomId) return
    const content = encodeEvent({ type: 'canvas_stroke', stroke })
    supabase.from('messages').insert({
      room_id: roomId,
      user_id: user.id,
      user_name: user.name,
      flame_color: user.flameColor,
      role_name: user.role,
      content,
      topic: get().currentTopic,
    })
  },

  requestFireDelta: delta => {
    const roomId = get().currentRoomId
    const user = get().user
    if (!roomId || !user) {
      get().setFireLevel(get().bonfire.fireLevel + delta)
      return
    }

    // leader: 直接结算并广播最终火势
    if (get().leaderId === user.id) {
      get().setFireLevel(get().bonfire.fireLevel + delta)
      return
    }

    // 非 leader: 发送意图，leader 收到后结算
    const content = encodeEvent({ type: 'fire_delta', delta })
    supabase.from('messages').insert({
      room_id: roomId,
      user_id: user.id,
      user_name: user.name,
      flame_color: user.flameColor,
      role_name: user.role,
      content,
      topic: get().currentTopic,
    })
  },
  
  findOrCreateRoom: async () => {
    const { user, selectedRole } = get()
    if (!user) return
    
    console.log('[Bonfire] findOrCreateRoom called, user:', user.name)
    const minParticipants =
      Number((import.meta as any).env?.VITE_MIN_PARTICIPANTS ?? 6) || 6
    
    try {
      // 查找等待中的房间（优先选择未满员的）
      console.log('[Bonfire] Searching for waiting rooms...')
      const { data: waitingRooms, error: roomsError } = await supabase
        .from('rooms')
        .select('id, created_at')
        .eq('status', 'waiting')
        .order('created_at', { ascending: true })
        .limit(10)
      if (roomsError) console.error('[Bonfire] Error fetching rooms:', roomsError)

      let roomId: string | undefined
      for (const r of waitingRooms ?? []) {
        const { count } = await supabase
          .from('participants')
          .select('*', { count: 'exact', head: true })
          .eq('room_id', r.id)
        if ((count ?? 0) < 6) {
          roomId = r.id
          break
        }
      }

      if (!roomId) {
        console.log('[Bonfire] Creating new room...')
        const { data: newRoom, error: createError } = await supabase
          .from('rooms')
          .insert({ status: 'waiting' })
          .select('id')
          .single()
        if (createError) console.error('[Bonfire] Error creating room:', createError)
        roomId = newRoom?.id
        console.log('[Bonfire] New room created:', roomId)
      } else {
        console.log('[Bonfire] Found joinable waiting room:', roomId)
      }
      
      if (roomId) {
        // 加入房间
        console.log('[Bonfire] Joining room:', roomId, 'as', user.name)
        const { error: joinError } = await supabase.from('participants').insert({ 
          room_id: roomId, 
          user_id: user.id,
          user_name: user.name,
          flame_color: user.flameColor,
          // 角色在“加入篝火”时再确认，避免匹配中途就写死
          role_name: selectedRole ?? null,
        })
        if (joinError) console.error('[Bonfire] Error joining room:', joinError)
        
        set({ currentRoomId: roomId, matchingUsers: [], isMatched: false })
        // 匹配阶段也启动同步：这样双方能立刻看到彼此加入
        await get().startRoomSync(roomId)
        
        // 轮询刷新当前房间成员（先展示已加入的人，再在达到阈值后允许进入）
        const poll = setInterval(async () => {
          const { data: participants } = await supabase
            .from('participants')
            .select('*')
            .eq('room_id', roomId)

          if (!participants) return

          const otherUsers = participants
            .filter((p: any) => p.user_id !== user.id)
            .map((p: any) => ({
              id: p.user_id,
              name: p.user_name,
              flameColor: p.flame_color,
              role: (p.role_name ?? undefined) as Role | undefined,
            }))

          set({ matchingUsers: otherUsers, isMatched: participants.length >= minParticipants })

          // 达到满员直接停止轮询（否则继续刷用于展示）
          if (participants.length >= 6) clearInterval(poll)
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
    
    const roomId = get().currentRoomId
    if (roomId) {
      // 写入/更新自己的角色（如果匹配阶段没选，现在才选）
      if (selectedRole) {
        await supabase
          .from('participants')
          .update({ role_name: selectedRole })
          .eq('room_id', roomId)
          .eq('user_id', user.id)
      }

      await supabase.from('rooms').update({ status: 'active' }).eq('id', roomId)

      // 进入篝火：UI 先切过去，然后靠 room sync 拉取成员/消息并实时更新
      set({
        screen: 'bonfire',
        bonfireUsers: [],
        messages: [],
        currentTopic: TOPICS[Math.floor(Math.random() * TOPICS.length)],
        lastMessageTime: null,
        myNextMessageTime: null,
        topicNextRotateAt: null,
        startTime: Date.now(),
        endReason: null,
        bonfire: {
          fireLevel: 50,
          wineTemp: 50,
          hasFish: false,
          bottleMessage: null,
          musicTrack: 0,
          isDark: false,
          canvasStrokes: [],
        },
      })

      // 确保订阅在 bonfire 阶段也在跑（如果匹配阶段已启动，会先 stop 再重建）
      await get().startRoomSync(roomId)
      return
    }
    
    // 回退：人机模式/无后端数据时仍可进入
    const allUsers = [user, ...matchingUsers.filter(u => u.isBot)].slice(0, 6)
    const bonfireUsersWithRoles = assignRoles(allUsers, selectedRole || undefined)
    
    set({
      screen: 'bonfire', bonfireUsers: bonfireUsersWithRoles, messages: [],
      currentTopic: TOPICS[Math.floor(Math.random() * TOPICS.length)],
      lastMessageTime: null, myNextMessageTime: null, topicNextRotateAt: null, startTime: Date.now(), endReason: null,
      bonfire: { fireLevel: 50, wineTemp: 50, hasFish: false, bottleMessage: null, musicTrack: 0, isDark: false, canvasStrokes: [] }
    })
  },
  
  sendMessage: async c => {
    const { user, currentRoomId, currentTopic } = get()
    if (!user) return
    
    console.log('[Bonfire] Sending message to room:', currentRoomId, 'content:', c)
    // 每人单独禁言 3 分钟（不需要同步）
    set({ lastMessageTime: Date.now(), myNextMessageTime: Date.now() + 180000 })

    if (currentRoomId) {
      const { data, error } = await supabase.from('messages').insert({ 
        room_id: currentRoomId, 
        user_id: user.id,
        user_name: user.name,
        flame_color: user.flameColor,
        role_name: user.role,
        content: c,
        topic: currentTopic
      }).select('*').single()
      if (error) {
        console.error('[Bonfire] Error sending message:', error)
        // 离线/失败回退：仍然本地展示
        const msg: Message = { id: `msg-${Date.now()}`, userId: user.id, userName: user.name, flameColor: user.flameColor, role: user.role, content: c, timestamp: new Date() }
        set(s => ({ messages: [...s.messages, msg] }))
      } else if (data) {
        const msg: Message = {
          id: data.id,
          userId: data.user_id,
          userName: data.user_name,
          flameColor: data.flame_color,
          role: (data.role_name ?? undefined) as Role | undefined,
          content: data.content,
          timestamp: new Date(data.created_at ?? Date.now()),
        }
        set(s => ({
          messages: s.messages.some(m => m.id === msg.id) ? s.messages : [...s.messages, msg],
        }))
        console.log('[Bonfire] Message saved to Supabase')
      }
    } else {
      // 人机/无房间：本地消息
      const msg: Message = { id: `msg-${Date.now()}`, userId: user.id, userName: user.name, flameColor: user.flameColor, role: user.role, content: c, timestamp: new Date() }
      set(s => ({ messages: [...s.messages, msg] }))
    }
  },
  
  rotateTopic: () => {
    const { currentTopic } = get()
    set({ currentTopic: TOPICS.filter(t => t !== currentTopic)[Math.floor(Math.random() * 2)] })
  },
  
  endBonfire: r => {
    const { currentRoomId } = get()
    if (currentRoomId) supabase.from('rooms').update({ status: 'ended' }).eq('id', currentRoomId)
    get().stopRoomSync()
    set({ screen: 'ended', endReason: r })
  },
  
  leaveBonfire: () => {
    get().stopRoomSync()
    set({ screen: 'entry', user: null, bonfireUsers: [], messages: [], matchingUsers: [], isMatched: false, selectedRole: null, startTime: null, endReason: null, currentRoomId: null })
  },
  
  stopRoomSync: () => {
    const ch = get().roomChannel
    if (ch) {
      try { supabase.removeChannel(ch) } catch {}
    }
    set({ roomChannel: null })
  },

  startRoomSync: async (roomId: string) => {
    // 避免重复订阅
    get().stopRoomSync()

    // 初次拉取
    await get().syncRoom()

    const channel = supabase
      .channel(`room:${roomId}`)
      // 订阅消息新增
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload: any) => {
          const row = payload.new
          if (!row) return

          const evt = typeof row.content === 'string' ? tryDecodeEvent(row.content) : null
          if (evt) {
            // fire_delta 只由 leader 结算为最终火势
            if (evt.type === 'fire_delta') {
              const me = get().user
              if (me && get().leaderId === me.id) {
                get().setFireLevel(get().bonfire.fireLevel + evt.delta)
              }
              return
            }
            applyRoomEvent(evt, set, get)
            return
          }

          const msg: Message = {
            id: row.id,
            userId: row.user_id,
            userName: row.user_name,
            flameColor: row.flame_color,
            role: (row.role_name ?? undefined) as Role | undefined,
            content: row.content,
            timestamp: new Date(row.created_at ?? Date.now()),
          }
          set(s => ({
            messages: s.messages.some(m => m.id === msg.id) ? s.messages : [...s.messages, msg],
          }))
        },
      )
      // 订阅成员变化
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants', filter: `room_id=eq.${roomId}` },
        async () => {
          // 任何成员变更都重新拉取一次成员表（简单可靠）
          const { data: participants } = await supabase
            .from('participants')
            .select('*')
            .eq('room_id', roomId)
            .order('joined_at', { ascending: true })

          if (!participants) return

          const users: User[] = participants.slice(0, 6).map((p: any) => ({
            id: p.user_id,
            name: p.user_name,
            flameColor: p.flame_color,
            role: (p.role_name ?? undefined) as Role | undefined,
          }))

          const leaderId = users[0]?.id ?? null
          set({ leaderId })

          const me = get().user
          const meFirst = me
            ? [...users.filter(u => u.id === me.id), ...users.filter(u => u.id !== me.id)]
            : users

          const withRoles = assignRoles(meFirst, get().selectedRole ?? undefined)

          // matching 屏幕只展示“其他人”；bonfire 屏幕展示全部
          const screen = get().screen
          if (screen === 'bonfire') {
            set({ bonfireUsers: withRoles })
          } else {
            set({
              matchingUsers: withRoles.filter(u => u.id !== me?.id),
            })
          }
        },
      )
      .subscribe()

    set({ roomChannel: channel })
  },

  syncRoom: async () => {
    const roomId = get().currentRoomId
    if (!roomId) return

    const [{ data: participants }, { data: msgs }] = await Promise.all([
      supabase.from('participants').select('*').eq('room_id', roomId).order('joined_at', { ascending: true }),
      supabase.from('messages').select('*').eq('room_id', roomId).order('created_at', { ascending: true }).limit(200),
    ])

    if (participants) {
      const users: User[] = participants.slice(0, 6).map((p: any) => ({
        id: p.user_id,
        name: p.user_name,
        flameColor: p.flame_color,
        role: (p.role_name ?? undefined) as Role | undefined,
      }))
      const leaderId = users[0]?.id ?? null
      set({ leaderId })
      const me = get().user
      const meFirst = me
        ? [...users.filter(u => u.id === me.id), ...users.filter(u => u.id !== me.id)]
        : users
      const withRoles = assignRoles(meFirst, get().selectedRole ?? undefined)

      const screen = get().screen
      if (screen === 'bonfire') set({ bonfireUsers: withRoles })
      else set({ matchingUsers: withRoles.filter(u => u.id !== me?.id) })
    }

    if (msgs) {
      const visible: Message[] = []
      for (const m of msgs) {
        const evt = typeof m.content === 'string' ? tryDecodeEvent(m.content) : null
        if (evt) {
          applyRoomEvent(evt, set, get)
          continue
        }
        visible.push({
          id: m.id,
          userId: m.user_id,
          userName: m.user_name,
          flameColor: m.flame_color,
          role: (m.role_name ?? undefined) as Role | undefined,
          content: m.content,
          timestamp: new Date(m.created_at ?? Date.now()),
        })
      }
      set({ messages: visible })
    }
  },
  
  botSendMessage: c => {
    // 在线房间不生成机器人消息，避免“冒充真人/不同步”
    if (get().currentRoomId) return
    const { bonfireUsers } = get()
    if (bonfireUsers.length === 0) return
    const bot = bonfireUsers[Math.floor(Math.random() * bonfireUsers.length)]
    set(s => ({ messages: [...s.messages, { id: `msg-${Date.now()}`, userId: bot.id, userName: bot.name, flameColor: bot.flameColor, role: bot.role, content: c, timestamp: new Date() }] }))
  },
  
  tick: () => {
    const { bonfire, screen, startTime, leaderId, user, topicNextRotateAt } = get()
    if (screen !== 'bonfire') return
    // 在线模式：只有 leader 推进时间轴，确保全员一致
    if (get().currentRoomId && leaderId && user && leaderId !== user.id) return
    if (startTime && Date.now() - startTime > 1800000) { get().endBonfire('时间到'); return }
    if (bonfire.fireLevel > 0) get().requestFireDelta(-0.3)
    if (bonfire.fireLevel <= 0) { get().endBonfire('篝火已熄灭'); return }

    // leader: 统一的话题轮换时间轴（默认 5 分钟一次）
    if (get().currentRoomId && user) {
      if (!topicNextRotateAt) {
        const next = Date.now() + 300000
        set({ topicNextRotateAt: next })
        const contentNext = encodeEvent({ type: 'set_topic_rotate_at', topicNextRotateAt: next })
        supabase.from('messages').insert({
          room_id: get().currentRoomId,
          user_id: user.id,
          user_name: user.name,
          flame_color: user.flameColor,
          role_name: user.role,
          content: contentNext,
          topic: get().currentTopic,
        })
      } else if (Date.now() >= topicNextRotateAt) {
        get().rotateTopic()
        const next = Date.now() + 300000
        set({ topicNextRotateAt: next })
        const contentTopic = encodeEvent({ type: 'set_topic', topic: get().currentTopic })
        const contentNext = encodeEvent({ type: 'set_topic_rotate_at', topicNextRotateAt: next })
        supabase.from('messages').insert({
          room_id: get().currentRoomId,
          user_id: user.id,
          user_name: user.name,
          flame_color: user.flameColor,
          role_name: user.role,
          content: contentTopic,
          topic: get().currentTopic,
        })
        supabase.from('messages').insert({
          room_id: get().currentRoomId,
          user_id: user.id,
          user_name: user.name,
          flame_color: user.flameColor,
          role_name: user.role,
          content: contentNext,
          topic: get().currentTopic,
        })
      }
    }
    // 仅人机模式才随机 bot 发言
    if (!get().currentRoomId && Math.random() < 0.08) {
      get().botSendMessage(['今天的星空真美啊', '我最近在想一些事...', '这首歌让我想起小时候', '深夜最容易胡思乱想了'][Math.floor(Math.random() * 4)])
    }
  },
}))
