import http from 'node:http';
import { Request } from 'express';
import { CreateWSSContextFnOptions } from '@trpc/server/adapters/ws';
import * as trpcExpress from '@trpc/server/adapters/express';
import { clerkMiddleware as clerkMiddlewareExpress, getAuth } from '@clerk/express';
import { clerkClient, EmailAddress } from '@clerk/clerk-sdk-node';
import { User } from 'generated/prisma';

import prisma from './db';

// Re-export clerkMiddleware for convenience
export const clerkMiddleware = clerkMiddlewareExpress;

// Type guard to check if it's a full Express request
function isExpressRequest(
  req: http.IncomingMessage | Request,
): req is Request {
  // Express.Request has a 'get' method, http.IncomingMessage does not.
  return 'get' in req;
}

export async function createAuthContext(
  opts?: trpcExpress.CreateExpressContextOptions | CreateWSSContextFnOptions,
): Promise<{ user: User | null }> {
  // For WebSocket connections, we cannot use getAuth from @clerk/express
  // as it relies on HTTP middleware. We return an unauthenticated context.
  if (!opts || !isExpressRequest(opts.req)) {
    return { user: null };
  }

  const { userId } = getAuth(opts.req);

  if (!userId) {
    return { user: null };
  }

  let user = await prisma.user.findUnique({
    where: { clerkId: userId },
  });

  if (!user) {
    try {
      const clerkUser = await clerkClient.users.getUser(userId);
      if (!clerkUser) {
        throw new Error(`Could not find clerk user for id ${userId}`);
      }
      const primaryEmail = clerkUser.emailAddresses.find(
        (e: EmailAddress) => e.id === clerkUser.primaryEmailAddressId,
      )?.emailAddress;
      if (!primaryEmail) {
        throw new Error(`Clerk user ${userId} does not have a primary email.`);
      }
      user = await prisma.user.create({
        data: {
          clerkId: userId,
          email: primaryEmail,
          name: (clerkUser.firstName && clerkUser.lastName
                  ? `${clerkUser.firstName} ${clerkUser.lastName}`
                  : clerkUser.username ?? clerkUser.emailAddresses?.[0]?.emailAddress ?? 'Name not provided'),
        },
      });
    } catch (error) {
      return { user: null };
    }
  }

  return { user };
}
