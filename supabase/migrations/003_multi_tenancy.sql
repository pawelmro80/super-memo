-- Migration: 003_multi_tenancy
-- Description: Adds Organizations, Classes, and Family structures with RLS.

-- 1. Organizations
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid references auth.users(id) not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table organizations enable row level security;

-- 2. Organization Members
create table organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('owner', 'admin', 'teacher', 'student')),
  joined_at timestamp with time zone default now(),
  unique(organization_id, user_id)
);

alter table organization_members enable row level security;

-- 3. Classes
create table classes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  teacher_id uuid references auth.users(id) not null, -- Primary teacher
  name text not null,
  created_at timestamp with time zone default now()
);

alter table classes enable row level security;

-- 4. Class Members (Students in a class)
create table class_members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references classes(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null, -- The student
  joined_at timestamp with time zone default now(),
  unique(class_id, user_id)
);

alter table class_members enable row level security;

-- 5. Assignments (Decks assigned to classes)
create table assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references classes(id) on delete cascade not null,
  deck_id uuid references decks(id) on delete cascade not null,
  assigned_at timestamp with time zone default now(),
  due_at timestamp with time zone
);

alter table assignments enable row level security;

-- 6. Family Members (Parent-Child)
create table family_members (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references auth.users(id) on delete cascade not null,
  child_id uuid references auth.users(id) on delete cascade not null,
  status text not null default 'pending' check (status in ('pending', 'active')),
  created_at timestamp with time zone default now(),
  unique(parent_id, child_id)
);

alter table family_members enable row level security;

-- 7. Modifications to Existing Tables
alter table decks add column org_id uuid references organizations(id) on delete set null;
-- cards org_id is denormalized or just joined? 
-- Decision: Keep normalized. Cards belong to decks. Decks belong to Orgs. 
-- However, strict RLS on cards might need a join. 
-- Let's NOT add org_id to cards yet to avoid data redundancy unless RLS performance demands it.
-- RLS on cards can join decks.

-- RLS POLICIES ===============================================================

-- Organizations
create policy "Members view org" on organizations
  for select using (
    exists (select 1 from organization_members where organization_id = organizations.id and user_id = auth.uid())
  );

create policy "Owners manage org" on organizations
  for all using (owner_id = auth.uid());

-- Organization Members
create policy "View own memberships" on organization_members
  for select using (user_id = auth.uid());

create policy "Org admins view members" on organization_members
  for select using (
    exists (
      select 1 from organization_members om 
      where om.organization_id = organization_members.organization_id 
      and om.user_id = auth.uid() 
      and om.role in ('owner', 'admin', 'teacher')
    )
  );

-- Classes
create policy "Org members view classes" on classes
  for select using (
    exists (select 1 from organization_members om where om.organization_id = classes.organization_id and om.user_id = auth.uid())
  );

create policy "Teachers manage classes" on classes
  for all using (
    teacher_id = auth.uid() 
    or exists (
       select 1 from organization_members om 
       where om.organization_id = classes.organization_id 
       and om.user_id = auth.uid() 
       and om.role in ('owner', 'admin')
    )
  );

-- Class Members
create policy "View class roster" on class_members
  for select using (
    user_id = auth.uid() -- self
    or exists (
      select 1 from classes c 
      join organization_members om on om.organization_id = c.organization_id 
      where c.id = class_members.class_id 
      and om.user_id = auth.uid() 
      and (om.role in ('owner', 'admin', 'teacher') or c.teacher_id = auth.uid())
    )
  );

-- Family Members
create policy "View family" on family_members
  for select using (parent_id = auth.uid() or child_id = auth.uid());

create policy "Parents manage family" on family_members
  for all using (parent_id = auth.uid());

-- UPDATING EXISTING POLICIES (Decks & Progress) ------------------------------

-- Update Decks RLS (Drop existing if needed or create new combined one?)
-- Current decks policy is likely "Enable all for now" or "Owners".
-- Let's redefine.

drop policy if exists "Users can CRUD their own decks" on decks;
drop policy if exists "Public decks are viewable by everyone" on decks;

create policy "Decks Access" on decks
  for select using (
    is_public = true
    or owner_id = auth.uid()
    or (
      org_id is not null and exists (
        select 1 from organization_members om
        where om.organization_id = decks.org_id
        and om.user_id = auth.uid()
      )
    )
  );

create policy "Decks Modify" on decks
  for all using (
    owner_id = auth.uid()
    or (
       org_id is not null and exists (
         select 1 from organization_members om
         where om.organization_id = decks.org_id
         and om.user_id = auth.uid()
         and om.role in ('owner', 'admin', 'teacher')
       )
    )
  );

-- Update Study Progress for Parents/Teachers
-- We need to enable broad Select for supervisors
-- Existing: "Users can CRUD their own study progress"

drop policy if exists "Users can CRUD their own study progress" on study_progress;

create policy "Users manage own progress" on study_progress
  for all using (user_id = auth.uid());

create policy "Supervisors view progress" on study_progress
  for select using (
    -- Teacher Check
    exists (
        select 1 from class_members cm
        join classes c on c.id = cm.class_id
        join organization_members om on om.organization_id = c.organization_id
        where cm.user_id = study_progress.user_id
        and om.user_id = auth.uid()
        and om.role in ('owner', 'admin', 'teacher')
    )
    -- Parent Check
    or exists (
        select 1 from family_members fm
        where fm.child_id = study_progress.user_id
        and fm.parent_id = auth.uid()
        and fm.status = 'active'
    )
  );
