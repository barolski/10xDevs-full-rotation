import type { APIRoute } from "astro";
import { createClient } from "@/lib/supabase";
import { safeNext, withNext } from "@/lib/redirect";
import { flashEmail } from "@/lib/auth-flash";

export const POST: APIRoute = async (context) => {
  const form = await context.request.formData();
  const email = form.get("email") as string;
  const password = form.get("password") as string;
  const next = safeNext(form.get("next"));

  const supabase = createClient(context.request.headers, context.cookies);
  if (!supabase) {
    return context.redirect(withNext("/auth/signup?error=supabase_not_configured", next));
  }
  // Send the confirmation link back to the host that served this request. Supabase only honours it
  // when the URL is on the project's redirect allow-list; otherwise it falls back to the Site URL.
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${context.url.origin}/auth/signin` },
  });

  if (error) {
    flashEmail(context.cookies, email, context.url.protocol === "https:");
    return context.redirect(withNext(`/auth/signup?error=${encodeURIComponent(error.code ?? "unknown")}`, next));
  }

  return context.redirect(withNext("/auth/confirm-email", next));
};
