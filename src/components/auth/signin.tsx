// pages/sign-in.tsx (or app/sign-in/page.tsx if using App Router)

import { SignIn as ClerkSignIn} from '@clerk/clerk-react';

export function SignIn() {
  return (
    <div className="flex flex-col-reverse h-screen">
      {/* Left side (SignIn) */}
      <div className="w-full flex items-center justify-center p-6">
        <ClerkSignIn
          appearance={{
            elements: {
              formButtonPrimary: 'bg-[#a12c40] hover:bg-[#7e2031] text-white text-sm font-medium rounded-md px-4 py-2',
            },
          }}
        />
      </div>

      {/* Right side (Logo or branding) */}
      <div className="w-full flex items-center justify-center p-6">
        <h1 className="text-[#a12c40] text-4xl" style={{ fontFamily: 'Adamina' }}>
            Chronology
        </h1>
      </div>
    </div>
  );
}
