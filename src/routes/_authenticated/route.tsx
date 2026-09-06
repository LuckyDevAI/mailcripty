import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/" });
    const { data: moderation, error: moderationError } = await supabase
      .from("account_moderation")
      .select("suspended")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (moderationError || moderation?.suspended) {
      await supabase.auth.signOut();
      throw redirect({ to: "/login", search: { suspended: moderation?.suspended ? "1" : undefined } });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
