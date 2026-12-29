import { createFileRoute } from "@tanstack/react-router";

import { AuthForm } from "@/components/app/AuthForm";
import { parseAuthSearch } from "@/lib/auth-path";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/login")({
  validateSearch: parseAuthSearch,
  head: () => ({ meta: [{ title: pageTitle("Log in") }] }),
  component: LoginPage,
});

function LoginPage() {
  const { next } = Route.useSearch();
  return <AuthForm mode="login" next={next ?? null} />;
}
