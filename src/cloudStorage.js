
import { supabase } from "./supabase";

export async function loadCloudData(userId) {
  const { data, error } = await supabase
    .from("campuskit_data")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.data ?? null;
}

export async function saveCloudData(userId, userData) {
  const { error } = await supabase
    .from("campuskit_data")
    .upsert(
      {
        user_id: userId,
        data: userData,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id",
      }
    );

  if (error) {
    throw error;
  }
}
