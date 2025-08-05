import { useAppSelector } from "@/hooks/redux";
import { SignIn as ClerkSignIn } from '@clerk/clerk-react'
import { dark } from '@clerk/themes';


export function SignIn() {
  const theme = useAppSelector((app) => app.ui.theme);

  console.log('Current theme:', theme);
  
  return (
    <ClerkSignIn appearance={{ theme: theme === 'black' ? dark : undefined }} />
  );
}