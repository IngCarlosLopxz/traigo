-- Migration: Add active_session_id to profiles for single active session (Roblox style)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS active_session_id TEXT;
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
