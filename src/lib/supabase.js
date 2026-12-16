import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  "https://apoohiggasfwtultlsqi.supabase.co";
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "sb_publishable__Di_2IR25Xr3G70_omO6Iw_UXhOYZZC";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
