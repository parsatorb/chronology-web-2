// hooks/useUser.ts
import { useUser as useClerkUser } from '@clerk/clerk-react';
import { useTRPC } from '@/utils/trpc';
import { useQuery } from '@tanstack/react-query';
import { RouterOutputs } from '@/shared/types/Router.types';

export type User = RouterOutputs['users']['getByClerkId'];

export function useUser() {
    const { user: clerkUser, isLoaded: clerkLoaded, isSignedIn } = useClerkUser();
    const trpc = useTRPC();
    const { data: userData, isLoading } = useQuery(trpc.users.getByClerkId.queryOptions(
        { clerkId: clerkUser?.id || '' },
        {
        enabled: (isSignedIn && !!clerkUser),
        }),
    );

    const isLoaded = clerkLoaded && !isLoading;

    return {
        user: userData,
        isLoaded,
        isSignedIn,
    };
}
