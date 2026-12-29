import { createFileRoute } from "@tanstack/react-router";

import { AuthForm } from "@/components/app/AuthForm";
import { parseAuthSearch } from "@/lib/auth-path";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/signup")({
  validateSearch: parseAuthSearch,
  head: () => ({ meta: [{ title: pageTitle("Sign up") }] }),
  component: SignupPage,
});

function SignupPage() {
  const { next } = Route.useSearch();
  return <AuthForm mode="signup" next={next ?? null} />;
}
