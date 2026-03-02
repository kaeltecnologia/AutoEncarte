
import { createClient } from '@supabase/supabase-js';
import { Product, Template, Segment, GlobalProduct, UserProduct } from '../types';

const supabaseUrl = 'https://yjwvycdlfjgkxwsszquc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlqd3Z5Y2RsZmpna3h3c3N6cXVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0Njc2NDcsImV4cCI6MjA4NzA0MzY0N30.Nvw974Y7y4UaxDzBhuM3xxjMLndlMFUuyBvbKmTUmso';
// SERVICE ROLE KEY — cole aqui a chave de Supabase → Settings → API → service_role
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlqd3Z5Y2RsZmpna3h3c3N6cXVjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTQ2NzY0NywiZXhwIjoyMDg3MDQzNjQ3fQ.--nyTwz1vCLSO6UDboxju9z-oGrUwOpzwE4V3JUEq4o';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Cliente admin (service role) — bypassa RLS e validações de e-mail
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

// Helper to check if we are in demo mode
export const isDemoMode = () => localStorage.getItem('autoencarte_demo_mode') === 'true';
