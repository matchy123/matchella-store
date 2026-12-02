import { redirect } from 'next/navigation';
import { isAdmin } from '@/server/admin-auth';
import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

// Every admin page below requires a valid admin session
export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
    if (!isAdmin()) redirect('/admin/login');
    return <AdminShell>{children}</AdminShell>;
}
