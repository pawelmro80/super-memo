# Project: Educational App – Master Execution Plan (v2: With Automated Testing)

Role: Senior Full-Stack Engineer & SDET (Software Development Engineer in Test).
Testing Standard: STRICT. No feature is considered "Done" until an automated test exists and passes.

## Phase 0: Foundation & Test Infrastructure (CRITICAL)
Context: Before building complex logic, we need a safety net. We will set up Vitest for logic/components and Playwright (later) for critical user flows.

- [ ] **Task 0.1: Test Environment Setup** <!-- id: 0.1 -->
    - [ ] Install testing dependencies (`vitest`, `jsdom`, `@testing-library/react`, etc).
    - [ ] Configure `vite.config.ts` to include Vitest setup.
    - [ ] Create `src/components/SmokeTest.test.tsx` and verify `npx vitest run`.

- [ ] **Task 0.2: Full System Audit & Bug Fixes (with verification)** <!-- id: 0.2 -->
    - [x] `verify_supabase_connection`: Verified via successful app usage.
    - [ ] `audit_rls_policies`: Review profiles, decks, and cards policies in `001_initial_schema.sql`.
    - [ ] `fix_image_rendering`: Test image upload/rendering in DeckDetail.
    - [x] `ui_consistency_check`: Fixed "Black Screen" crash in StudySession and GameCard flip.
    - [ ] `type_safety`: Run `tsc` and fix errors.

## Phase 1: The Core Learning Engine (TDD Style)
Context: We are building the Spaced Repetition (SM-2) algorithm. This is pure math/logic, perfect for Unit Testing.

- [ ] **Task 1.1: SM-2 Algorithm (Test-Driven)** <!-- id: 1.1 -->
    - [ ] Step 1 (Test): Create `src/lib/sm2.test.ts` with cases A, B, C.
    - [ ] Step 2 (Code): Create `src/lib/sm2.ts` and implement logic.
    - [ ] Step 3 (Verify): Run `npx vitest run src/lib/sm2.test.ts`.

- [x] **Task 1.2: Database & Scheduling** <!-- id: 1.2 -->
    - [x] Update schema for scheduling (Implemented in `study_progress` table).
    - [x] Create `review_logs` table (Implemented in `001_initial_schema.sql`).
    - [ ] Verify schema matches strict SM-2 requirements.

- [ ] **Task 1.3: Study Session Logic (Integration Test)** <!-- id: 1.3 -->
    - [ ] Step 1 (Test): Create `src/hooks/useStudySession.test.ts` (mocking Supabase).
    - [x] Step 2 (Code): Implement `useStudySession` hook and UI (UI largely done in `StudySession.tsx`).
    - [ ] Refactor `StudySession.tsx` to use the new `sm2.ts` module and ensure clean separation of concerns.

## Phase 2: Architecture & School Logic (Multi-Tenancy)
Context: Pivot to B2B School Platform.

- [ ] **Task 2.1: Organization Schema** <!-- id: 2.1 -->
    - [ ] Create tables: `organizations`, `organization_members`, `groups`.

- [ ] **Task 2.2: Class Management (Component Tests)** <!-- id: 2.2 -->
    - [ ] Step 1 (Test): Create `src/features/school/CreateClassForm.test.tsx`.
    - [ ] Step 2 (Code): Build the UI components.

- [ ] **Task 2.3: Assignments Logic** <!-- id: 2.3 -->
    - [ ] Allow Teachers to "Assign" a specific Deck to a Group.

## Phase 3: Analytics & Teacher Insights
Context: Progress verification for teachers.

- [ ] **Task 3.1: Data Aggregation (Backend)** <!-- id: 3.1 -->
    - [ ] Create Supabase RPC functions (`get_class_activity`, `get_problematic_cards`).

- [ ] **Task 3.2: Visualization (Frontend)** <!-- id: 3.2 -->
    - [ ] Implement charts ("Class Heatmap", "Hardest Concepts").

## Phase 4: Native Mobile Transformation (Capacitor)
Context: Offline capabilities and native experience.

- [ ] **Task 4.1: Capacitor Integration** <!-- id: 4.1 -->
    - [ ] Initialize Capacitor, config android/ios.
    - [ ] UI Tweaks (viewport, hover states).

- [ ] **Task 4.2: Touch Gestures (Swipe to Grade)** <!-- id: 4.2 -->
    - [ ] Implement swipe gestures (Left/Right) in Study Mode.

- [ ] **Task 4.3: Offline Strategy** <!-- id: 4.3 -->
    - [ ] Implement "Offline First" architecture (RxDB or TanStack Query Persist).
