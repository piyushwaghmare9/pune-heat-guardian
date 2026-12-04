import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { Role, User } from '@/types/auth';

/**
 * Verifies the Firebase `session` cookie and loads the user profile from Firestore,
 * falling back to token claims if no Firestore document exists yet.
 */
export async function getServerSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    const decodedClaims = await adminAuth.verifySessionCookie(sessionCookie, true);
    let userData: Record<string, unknown> | undefined;

    try {
      const userDoc = await adminDb.collection('users').doc(decodedClaims.uid).get();
      if (userDoc.exists) {
        userData = userDoc.data();
      }
    } catch {
      // Fall back to decoded claims if Firestore profile lookup fails.
    }

    return {
      id: decodedClaims.uid,
      name: (userData?.name as string) || (decodedClaims.name as string) || 'User',
      email: (userData?.email as string) || decodedClaims.email || '',
      role: (userData?.role as Role) || 'USER',
      status: (userData?.status as User['status']) || 'ACTIVE',
      createdAt: (userData?.createdAt as string) || new Date().toISOString(),
      organizationId: userData?.organizationId as string | undefined,
      vendorId: userData?.vendorId as string | undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the authenticated, non-suspended session user or returns an HTTP error response.
 */
export async function requireActiveSessionUser(): Promise<
  { user: User; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getServerSessionUser();
  if (!user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (user.status === 'SUSPENDED') {
    return { error: NextResponse.json({ error: 'Account suspended' }, { status: 403 }) };
  }
  return { user };
}
