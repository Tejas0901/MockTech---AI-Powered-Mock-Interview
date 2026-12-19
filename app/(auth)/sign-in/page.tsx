import React from "react";
import AuthForm from "../_components/AuthForm";

export default function SignInPage({
  searchParams,
}: {
  searchParams?: { redirect?: string };
}) {
  const redirectTo =
    typeof searchParams?.redirect === "string"
      ? searchParams.redirect
      : undefined;

  return <AuthForm mode="login" redirectTo={redirectTo} />;
}
