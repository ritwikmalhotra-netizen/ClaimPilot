import { Suspense } from "react";
import { SignInForm } from "./SignInForm";

export default function SignInPage() {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-84px)] max-w-7xl place-items-center px-4 py-10 lg:px-6">
      <Suspense>
        <SignInForm />
      </Suspense>
    </main>
  );
}
