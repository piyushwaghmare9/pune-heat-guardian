import { NextResponse } from 'next/server';
import { requireActiveSessionUser } from '@/lib/firebase/server-auth';

export async function GET() {
  const authResult = await requireActiveSessionUser();
  if (authResult.error) {
    return authResult.error;
  }

  return NextResponse.json({ user: authResult.user });
}
