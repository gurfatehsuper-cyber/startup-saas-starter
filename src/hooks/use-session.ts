import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

// Client-side session for session-aware controls (header buttons, /auth redirect).
// Page protection is the _authenticated layout's job, not this hook's.
export function useSession() {
  const { data, isPending } = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      return user ? { id: user.id, email: user.email ?? "" } : null;
    },
    staleTime: 0,
  });
  return { user: data ?? null, isPending };
}
