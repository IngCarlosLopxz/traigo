-- Migration: Add id_number (cédula / documento de identidad) to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS id_number TEXT;
