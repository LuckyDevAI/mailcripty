import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { mfaPending } from "@/lib/mfa";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/" });
    if (await mfaPending()) throw redirect({ to: "/verifica-2fa" });
    const { data: moderation, error: moderationError } = await supabase
      .from("account_moderation")
      .select("suspended")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (moderationError || moderation?.suspended) {
      await supabase.auth.signOut();
      throw redirect({ to: "/login" });
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
