/*
# Add event milestones

## Changes
Adds a `milestones` jsonb column to `events` for a lightweight per-dinner
checklist (date secured, page created, venue secured, page approved).
Each key maps to `{ done: boolean, date: string | null }`. Purely additive —
no existing columns or tables are modified.
*/

ALTER TABLE events ADD COLUMN IF NOT EXISTS milestones jsonb NOT NULL DEFAULT '{}'::jsonb;
