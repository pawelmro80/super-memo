export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string
                    app_language: string | null
                    username: string | null
                    avatar_url: string | null
                    xp_total: number
                    streak_current: number
                    streak_last_updated: string | null
                    daily_goal: number
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id: string
                    app_language?: string | null
                    username?: string | null
                    avatar_url?: string | null
                    xp_total?: number
                    streak_current?: number
                    streak_last_updated?: string | null
                    daily_goal?: number
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    app_language?: string | null
                    username?: string | null
                    avatar_url?: string | null
                    xp_total?: number
                    streak_current?: number
                    streak_last_updated?: string | null
                    daily_goal?: number
                    created_at?: string
                    updated_at?: string
                }
            }
            decks: {
                Row: {
                    id: string
                    owner_id: string
                    org_id: string | null
                    title: string
                    description: string | null
                    is_public: boolean
                    settings: Json
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    owner_id: string
                    org_id?: string | null
                    title: string
                    description?: string | null
                    is_public?: boolean
                    settings?: Json
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    owner_id?: string
                    org_id?: string | null
                    title?: string
                    description?: string | null
                    is_public?: boolean
                    settings?: Json
                    created_at?: string
                    updated_at?: string
                }
            }
            cards: {
                Row: {
                    id: string
                    deck_id: string
                    type: 'text' | 'image_mix' | 'audio'
                    content_front: Json
                    content_back: Json
                    ai_metadata: Json | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    deck_id: string
                    type?: 'text' | 'image_mix' | 'audio'
                    content_front: Json
                    content_back: Json
                    ai_metadata?: Json | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    deck_id?: string
                    type?: 'text' | 'image_mix' | 'audio'
                    content_front?: Json
                    content_back?: Json
                    ai_metadata?: Json | null
                    created_at?: string
                    updated_at?: string
                }
            }
            study_progress: {
                Row: {
                    user_id: string
                    card_id: string
                    state: 'new' | 'learning' | 'review' | 'relearning'
                    interval: number
                    ease_factor: number
                    repetition_count: number
                    next_review_at: string
                    last_reviewed_at: string | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    user_id: string
                    card_id: string
                    state?: 'new' | 'learning' | 'review' | 'relearning'
                    interval?: number
                    ease_factor?: number
                    repetition_count?: number
                    next_review_at?: string
                    last_reviewed_at?: string | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    user_id?: string
                    card_id?: string
                    state?: 'new' | 'learning' | 'review' | 'relearning'
                    interval?: number
                    ease_factor?: number
                    repetition_count?: number
                    next_review_at?: string
                    last_reviewed_at?: string | null
                    created_at?: string
                    updated_at?: string
                }
            }
            review_logs: {
                Row: {
                    id: string
                    user_id: string
                    card_id: string
                    grade: number
                    reviewed_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    card_id: string
                    grade: number
                    reviewed_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    card_id?: string
                    grade?: number
                    reviewed_at?: string
                }
            }
            organizations: {
                Row: {
                    id: string
                    name: string
                    owner_id: string
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    name: string
                    owner_id: string
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    name?: string
                    owner_id?: string
                    created_at?: string
                    updated_at?: string
                }
            }
            organization_members: {
                Row: {
                    id: string
                    organization_id: string
                    user_id: string
                    role: 'owner' | 'admin' | 'teacher' | 'student'
                    joined_at: string
                }
                Insert: {
                    id?: string
                    organization_id: string
                    user_id: string
                    role: 'owner' | 'admin' | 'teacher' | 'student'
                    joined_at?: string
                }
                Update: {
                    id?: string
                    organization_id?: string
                    user_id?: string
                    role?: 'owner' | 'admin' | 'teacher' | 'student'
                    joined_at?: string
                }
            }
            classes: {
                Row: {
                    id: string
                    organization_id: string
                    teacher_id: string
                    name: string
                    created_at: string
                }
                Insert: {
                    id?: string
                    organization_id: string
                    teacher_id: string
                    name: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    organization_id?: string
                    teacher_id?: string
                    name?: string
                    created_at?: string
                }
            }
            class_members: {
                Row: {
                    id: string
                    class_id: string
                    user_id: string
                    joined_at: string
                }
                Insert: {
                    id?: string
                    class_id: string
                    user_id: string
                    joined_at?: string
                }
                Update: {
                    id?: string
                    class_id?: string
                    user_id?: string
                    joined_at?: string
                }
            }
            assignments: {
                Row: {
                    id: string
                    class_id: string
                    deck_id: string
                    assigned_at: string
                    due_at: string | null
                }
                Insert: {
                    id?: string
                    class_id: string
                    deck_id: string
                    assigned_at?: string
                    due_at?: string | null
                }
                Update: {
                    id?: string
                    class_id?: string
                    deck_id?: string
                    assigned_at?: string
                    due_at?: string | null
                }
            }
            family_members: {
                Row: {
                    id: string
                    parent_id: string
                    child_id: string
                    status: 'pending' | 'active'
                    created_at: string
                }
                Insert: {
                    id?: string
                    parent_id: string
                    child_id: string
                    status?: 'pending' | 'active'
                    created_at?: string
                }
                Update: {
                    id?: string
                    parent_id?: string
                    child_id?: string
                    status?: 'pending' | 'active'
                    created_at?: string
                }
            }
        }
        Functions: {
            get_class_progress: {
                Args: {
                    p_class_id: string
                }
                Returns: {
                    user_id: string
                    username: string | null
                    avatar_url: string | null
                    xp_total: number
                    streak_current: number
                    cards_due_count: number
                }[]
            }
        }
    }
}
