# Multi-Tenancy & Security Architecture

## Overview
We are moving from a single-user model to a multi-tenant model to support Schools (Organizations).
Users can belong to multiple organizations with different roles.

## 1. Schema Extensions

### New Tables
| Table | Description | RLS Scope |
|-------|-------------|-----------|
| `organizations` | Schools/Institutions | Members only |
| `organization_members` | Link User <-> Org | Self + Org Admin |
| `classes` | Groups within an Org | Org Members |
| `class_members` | Link User <-> Class | Self + Teacher + Admin |
| `assignments` | Deck <-> Class link | Class Members |
| `family_members` | Link Parent <-> Child | Self + Parent |

### Modifications to Existing Tables
- `decks`: Add `org_id` (UUID, nullable).
- `cards`: Add `org_id` (UUID, nullable) - derived from Deck.

## 2. Roles & Permissions

| Role | Capabilities |
|------|--------------|
| **Owner** | Full control over Organization, Classes, Members. |
| **Teacher** | Create Classes, Assign Decks, View Student Progress (in their classes). |
| **Student** | View assigned Decks, Study, View own Progress. |
| **Parent** | View Child's Progress, Receive Recommendations (Read-Only). |

## 3. RLS Matrix

### `decks` Table
```sql
-- Policy: "Access Policy"
(is_public = true) 
OR (owner_id = auth.uid()) 
OR (
  org_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM organization_members 
    WHERE organization_id = decks.org_id 
    AND user_id = auth.uid()
  )
)
```

### `study_progress` Table
```sql
-- Policy: "View Progress"
(user_id = auth.uid()) -- Self
OR (
  -- Teacher of a class the student is in
  EXISTS (
    SELECT 1 FROM class_members cm_student
    JOIN classes c ON c.id = cm_student.class_id
    JOIN organization_members om_teacher ON om_teacher.organization_id = c.organization_id
    WHERE cm_student.user_id = study_progress.user_id -- Target Student
    AND om_teacher.user_id = auth.uid() -- Viewer (Teacher)
    AND (om_teacher.role = 'teacher' OR om_teacher.role = 'owner')
  )
)
OR (
  -- Parent of the student
  EXISTS (
    SELECT 1 FROM family_members
    WHERE child_id = study_progress.user_id
    AND parent_id = auth.uid()
  )
)
```

## 4. Migration Strategy
1. Create new tables (`organizations`, `classes`, `family_members`).
2. Add `org_id` to `decks` (nullable).
3. Backfill? No, existing users keep personal decks (`org_id` = NULL).
4. Update RLS policies on `decks` to include Org logic.
