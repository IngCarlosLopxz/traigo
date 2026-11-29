-- Migration: Revert public.profiles REPLICA IDENTITY to DEFAULT
-- Single-session guard now uses Realtime Broadcast + foreground check instead of postgres_changes on profiles.
-- Verified no consumer in the codebase uses payload.old on public.profiles.
ALTER TABLE public.profiles REPLICA IDENTITY DEFAULT;
