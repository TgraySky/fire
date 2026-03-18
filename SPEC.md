# 篝火 (Bonfire) - App Specification

## 1. Project Overview

**Project Name:** 篝火 (Bonfire)  
**Tagline:** 深夜灵魂避难所 (Night Soul Sanctuary)  
**Type:** Social Mobile Application  
**Core Concept:** A micro-social drift bottle experience centered around a virtual bonfire. Users are assigned small flames, gather at a virtual riverside camp to light a bonfire together, and engage in mindful conversations with assigned roles.  
**Target Users:** 孤独的都市人、思考者、失眠者、渴望深度交流而非快餐社交的人

---

## 2. Core Design Principles

- **慢社交** (Slow Social) - 拒绝快餐社交，追求深度交流
- **仪式感** (Ritual) - 时间锁机制，夜晚专属
- **共同协作** (Collaboration) - 一起生火、分工任务

---

## 3. Time Restriction

- **Allowed Hours:** 5:00 PM - 8:00 AM (next day)
- **Day Mode (Gray):** 8:00 AM - 5:00 PM
  - Show "昨日灰烬" (yesterday's ashes) - previous session highlights
  - Countdown to next session
- **Morning Reset:** 8:00 AM - Bonfire dies, group disbands

---

## 4. Core User Flow

### 4.1 Entry (App Launch)
1. Check current time → If outside allowed hours, show "灰烬" or countdown
2. If within hours → Animate flame appearing with haptic feedback
3. User receives their "小火苗" (small flame) - unique visual identity
4. Enter virtual "江滩营地" (Riverside Camp) with ambient sounds

### 4.2 Visual Style
- **Low-Poly** or **Hand-drawn illustration** style
- Dark background, only fire area is warm colored
- Minimal UI, gesture-based interactions

### 4.3 Finding Others
- Virtual campground with other online users (represented by their flames)
- Each flame has unique color/animation
- Randomly assigned to a "营地" (camp)

### 4.4 Bonfire Formation
- Need exactly **6 people** to light one bonfire
- Everyone contributes their flame → bonfire lights up
- Transition animation: 6 small flames → 1 large bonfire

### 4.5 Role Assignment (Automatic)
Once bonfire is lit, randomly assign roles:
| Role | Emoji | Task Description |
|------|-------|------------------|
| 烧酒 | 🍶 | 划动屏幕控制火候，保持酒温，屏幕泛起红光 |
| 添柴 | 🪵 | 节奏点击保持火势，柴火断了聊天框会变暗 |
| 钓鱼 | 🎣 | 震动时提竿，可能钓到鱼或漂流瓶 |
| 烤鱼 | 🐟 | 翻转鱼肉，香气特效飘向屏幕 |
| 画画 | 🎨 | 六人共用画布，随手涂鸦心情 |
| 放音乐 | 🎵 | 选择背景白噪音(雨声/虫鸣/轻音乐) |

### 4.6 Conversation Mode
- **One message every 5 minutes** (cooldown timer visible)
- **Input prompt:** "这一刻，你想对星空/生命/自己说什么？"
- **Topics (rotate):** 
  - 星空 (Stars)
  - 人类生命 (Human life)
  - 自己 (Self/reflection)
- Display current topic prominently

---

## 5. Audio Design (Critical)

- **3D环绕篝火** - Crackling fire sounds
- **远处江水** - Flowing water
- **打字时** - Typewriter or wood cracking sounds
- **任务交互** - Tactile feedback

---

## 6. Social Protection

- **无头像** - Everyone is a dark silhouette around the fire
- **火尽即散** - 8 AM bonfire dies, group disbands
- **留白机制** - "交换余温" to add friends, otherwise drift away

---

## 7. UI/UX Design

### 7.1 Color Palette
- **Primary:** #FF6B35 (Warm Orange - fire)
- **Secondary:** #1A1A2E (Deep Night Blue)
- **Accent:** #FFE66D (Golden Yellow - flame glow)
- **Background:** #0F0F1A (Dark night sky)
- **Text:** #FFFFFF, #B8B8C8

### 7.2 Visual Elements
- **Flame Animation:** Subtle flickering, particle effects
- **Campfire:** Animated flames, ember particles
- **Stars:** Twinkling background in night sky
- **Water:** Subtle ripple effect (river)
- **Low-poly style:** Geometric shapes with warm lighting

### 7.3 Screens
1. **Lock/Gray Screen** - Time restriction / yesterday's ashes
2. **Entry** - Flame assignment animation with haptic
3. **Campground** - Main social space with other flames
4. **Bonfire Room** - 6-person chat with task display
5. **Tasks** - Interactive mini-games for each role

---

## 8. Technical Architecture

### 8.1 Tech Stack
- **Framework:** React + Vite
- **State:** Zustand
- **Animation:** CSS animations + React

### 8.2 Data Models
```typescript
User {
  id: string
  flameColor: string
  flameStyle: number
  role?: Role
  joinedAt: Date
}

Bonfire {
  id: string
  participants: User[6]
  roles: RoleAssignment[]
  startedAt: Date
  currentTopic: string
}

Message {
  id: string
  userId: string
  content: string
  timestamp: Date
}
```

---

## 9. MVP Features

- [x] Time restriction (demo mode: always on)
- [x] Flame assignment on entry
- [x] Campground with other flames
- [x] Select 5 others to start bonfire
- [x] Bonfire animation when 6 people gather
- [x] Role assignment display
- [x] 5-minute message cooldown
- [x] Topic rotation
- [ ] Task mini-games
- [ ] Audio/sound effects
- [ ] Morning reset / group disband

---

## 10. Acceptance Criteria

- [x] App shows entry screen within allowed hours
- [x] User receives unique flame on entry
- [x] Campground shows other "users" (mocked)
- [x] Can select 5 flames to initiate bonfire
- [x] 6 people (self + 5) triggers bonfire animation
- [x] Roles displayed clearly
- [x] Message input has 5-minute cooldown
- [x] Topic displayed prominently
- [x] Night sky/stars visual theme throughout
