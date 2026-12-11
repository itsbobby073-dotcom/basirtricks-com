// BasirTricks.com Phase 1 — Supabase / PostgreSQL schema (run in Supabase SQL editor when DB ready)
// Auth users are managed by Supabase Auth (auth.users). This mirrors profiles here.
create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  phone text,
  role text not null default 'user' check (role in ('user','admin')),
  preferred_language text default 'roman_urdu',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  num text,
  title text not null,
  level text,
  description text,
  category text,
  thumbnail_url text,
  created_at timestamptz default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  title text,
  mode text default 'full',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant','system')),
  content text not null,
  provider text,
  model text,
  created_at timestamptz default now()
);

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  text text not null,
  importance int default 1,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete set null,
  provider text not null,
  model text,
  input_tokens int,
  output_tokens int,
  status text,
  error text,
  created_at timestamptz default now()
);

create index if not exists idx_messages_conversation on messages(conversation_id);
create index if not exists idx_memories_user on memories(user_id);
create index if not exists idx_conversations_user on conversations(user_id);
create index if not exists idx_usage_user on ai_usage_logs(user_id);

-- Row Level Security: enable and allow users to own their rows (policies scaffold, refine before launch)
alter table profiles enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table memories enable row level security;
alter table ai_usage_logs enable row level security;
alter table courses enable row level security;

create policy "profiles self" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "courses public read" on courses for select using (true);
create policy "conversations self" on conversations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "messages via conversation" on messages for all using (exists (select 1 from conversations c where c.id = messages.conversation_id and c.user_id = auth.uid())) with check (exists (select 1 from conversations c where c.id = messages.conversation_id and c.user_id = auth.uid()));
create policy "memories self" on memories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "usage self read" on ai_usage_logs for select using (auth.uid() = user_id);

-- Phase 2 additions: lessons, progress, live classes
create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  title text not null,
  description text,
  video_url text,
  duration_mins int,
  "order" int not null default 1,
  is_free boolean not null default false,
  created_at timestamptz default now()
);
create table if not exists lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  completed boolean not null default false,
  updated_at timestamptz default now(),
  unique (user_id, lesson_id)
);
create table if not exists live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete set null,
  title text not null,
  platform text not null default 'Zoom',
  meeting_url text,
  date date,
  time time,
  timezone text default 'Asia/Karachi',
  status text not null default 'upcoming' check (status in ('upcoming','live','done')),
  recording_url text,
  created_at timestamptz default now()
);
create table if not exists live_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  live_class_id uuid not null references live_classes(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, live_class_id)
);
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  created_at timestamptz default now()
);
create index if not exists idx_lessons_course on lessons(course_id);
create index if not exists idx_progress_user on lesson_progress(user_id);
create index if not exists idx_live_course on live_classes(course_id);
create index if not exists idx_reg_user on live_registrations(user_id);
alter table lessons enable row level security;
alter table lesson_progress enable row level security;
alter table live_classes enable row level security;
alter table live_registrations enable row level security;
alter table announcements enable row level security;
create policy "lessons public read" on lessons for select using (true);
create policy "progress self" on lesson_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "live public read" on live_classes for select using (true);
create policy "reg self" on live_registrations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "announcements public read" on announcements for select using (true);

-- Phase 4 additions: long-term memory (pinned/source, retention 180d / max 100)
-- Idempotent — safe to run even if columns already exist.
alter table memories add column if not exists pinned boolean not null default false;
alter table memories add column if not exists source text not null default 'manual';
alter table memories alter column text type varchar(500);
alter table memories alter column type set default 'other';
create index if not exists idx_memories_user_importance on memories(user_id, importance);
create index if not exists idx_memories_updated on memories(updated_at);
-- Retention enforcement (app-level, idempotent guard):
-- Unpinned memories auto-expire after 180 days; users can list/keep/delete on /memory.
-- There is NO unlimited/lifetime memory guarantee — limits are intentional.
-- Example manual cleanup (optional, run monthly in Supabase SQL editor):
-- delete from memories where pinned = false and updated_at < now() - interval '180 days';
-- Conversation history: messages already cascade-delete with their conversation.

-- Phase 5 additions: AI tools directory (9 categories)
create table if not exists ai_tools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text,
  features text,
  tutorial text,
  link text,
  created_at timestamptz default now()
);
create index if not exists idx_ai_tools_category on ai_tools(category);
alter table ai_tools enable row level security;
create policy "ai_tools public read" on ai_tools for select using (true);
