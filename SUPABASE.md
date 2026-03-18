# 篝火 App - Supabase 后端设置

## 立即需要做的

在 Supabase 后台的 **SQL Editor** 中执行以下 SQL:

```sql
-- 用户表
create table users (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  flame_color text not null,
  created_at timestamptz default now()
);

-- 篝火房间表
create table bonfire_rooms (
  id uuid default gen_random_uuid() primary key,
  status text default 'waiting',
  fire_level int default 50,
  current_topic text default '星空',
  started_at timestamptz default now(),
  ended_at timestamptz
);

-- 房间成员表
create table room_members (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references bonfire_rooms(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  role text,
  joined_at timestamptz default now(),
  unique(room_id, user_id)
);

-- 消息表
create table messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references bonfire_rooms(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  content text not null,
  topic text,
  created_at timestamptz default now()
);

-- 开启实时订阅
alter publication supabase_realtime add table bonfire_rooms;
alter publication supabase_realtime add table room_members;
alter publication supabase_realtime add table messages;

-- RLS 策略
alter table users enable row level security;
alter table bonfire_rooms enable row level security;
alter table room_members enable row level security;
alter table messages enable row level security;

create policy "allow_all" on users for all using (true);
create policy "allow_all_rooms" on bonfire_rooms for all using (true);
create policy "allow_all_members" on room_members for all using (true);
create policy "allow_all_messages" on messages for all using (true);
```

## 测试

App 已启动: **http://localhost:5177**

现在你可以:
1. 点击"进入营地"
2. 系统会自动匹配(本地bot模拟)
3. 选择角色后加入篝火

等SQL执行后,多人模式就会自动生效!
