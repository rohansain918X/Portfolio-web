import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/auth';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin Inbox — Rohan Sain',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const isAuthed = verifyAdminSessionToken(token);

  return <AdminDashboard initialAuthenticated={isAuthed} />;
}
