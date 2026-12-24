import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// .env.local에 주소와 키를 넣었는지. 안 넣었으면 화면에 안내가 나온다.
export const hasSupabaseKeys = Boolean(url && key);

export const supabase = createClient(
  url || "http://localhost",
  key || "not-set",
);
