import { createClient } from "@/lib/supabase/server";
import { displayNameForUser } from "@/lib/profile/display";
import { TodayClient } from "./today-client";

export const metadata = {
  title: "Today",
};

export default async function TodayPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const displayName = displayNameForUser(user);
  const firstName = displayName?.split(/\s+/)[0] ?? null;

  return (
    <div className="pulse-page-wide">
      <TodayClient firstName={firstName} />
    </div>
  );
}
