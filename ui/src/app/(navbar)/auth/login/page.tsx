"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const ERRORS: Record<string, string> = {
  denied: "Sign-in was cancelled or this account has no access.",
  expired: "The sign-in took too long. Try again.",
  state: "The sign-in could not be verified. Try again.",
  nonce: "The sign-in could not be verified. Try again.",
  exchange: "Could not complete sign-in. Try again.",
  config: "Sign-in is not configured.",
};

function LoginCard() {
  const params = useSearchParams();
  const redirect = params.get("redirect");
  const error = params.get("error");
  const href = `/api/auth/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ""}`;

  return (
    <div className="h-[90vh] flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold tracking-tight">Admin sign in</CardTitle>
          <CardDescription className="text-slate-600">
            Use your Procyon account to manage the site.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p role="alert" className="text-sm text-red-600 text-center">
              {ERRORS[error] ?? "Sign-in failed. Try again."}
            </p>
          )}
          {/* Plain link: this is a full-page redirect to the identity provider. */}
          <Button asChild className="w-full h-11 font-medium">
            <a href={href}>Sign in with SSO</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginCard />
    </Suspense>
  );
}
