/// <reference types="vite/client" />
import { createClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://zloybmlteeihnvpabuuy.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY =
  "ANON_KEY";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
