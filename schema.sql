-- 篝火 App 数据库 Schema

-- 1. 用户表
create table if not exists users (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  flame_color text not null,
  created_at timestamptz default now()
);

-- 2. 篝火房间表
create table if not exists bonfire_rooms (
  id uuid default gen_random_uuid() primary key,
  status text default 'waiting' check (status in ('waiting', 'active', 'ended')),
  fire_level int default 50,
  current_topic text default '星空',
  started_at timestamptz default now(),
  ended_at timestamptz
);

-- 3. 房间成员表
create table if not exists room_members (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references bonfire_rooms(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  role text,
  joined_at timestamptz default now(),
  unique(room_id, user_id)
);

-- 4. 消息表
create table if not exists messages (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references bonfire_rooms(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  content text not null,
  topic text,
  created_at timestamptz default now()
);

-- 5. 开启实时订阅
alter publication supabase_realtime add table bonfire_rooms;
alter publication supabase_realtime add table room_members;
alter publication supabase_realtime add table messages;

-- 6. RLS 策略 (允许所有人读取写入)
alter table users enable row level security;
alter table bonfire_rooms enable row level security;
alter table room_members enable row level security;
alter table messages enable row level security;

-- 允许所有操作 (开发阶段)
create policy "允许所有用户操作" on users for all using (true);
create policy "允许所有房间操作" on bonfire_rooms for all using (true);
create policy "允许所有成员操作" on room_members for all using (true);
create policy "允许所有消息操作" on messages for all using (true);
