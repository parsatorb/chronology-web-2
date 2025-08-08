import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';

export function Protected({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SignedIn>
        {children}
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
