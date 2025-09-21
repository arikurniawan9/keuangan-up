'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Home, ArrowLeftRight, LayoutGrid, Users, Activity, LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';

const operatorNavLinks = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
  { name: 'Categories', href: '/categories', icon: LayoutGrid },
];

const adminNavLinks = [
  ...operatorNavLinks,
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Activity Logs', href: '/activity-logs', icon: Activity },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin';
  const navLinks = isAdmin ? adminNavLinks : operatorNavLinks;

  return (
    <div className="flex h-full flex-col px-3 py-4 md:px-2 bg-gray-50 border-r">
      <Link
        className="mb-2 flex h-20 items-end justify-start rounded-md bg-blue-600 p-4 md:h-40"
        href="/"
      >
        <div className="w-32 text-white md:w-40">
            <h1 className="text-2xl font-bold">Keuangan UP</h1>
        </div>
      </Link>
      <div className="flex grow flex-row justify-between space-x-2 md:flex-col md:space-x-0 md:space-y-2">
        <div className="flex-grow">
            {navLinks.map((link) => {
            const LinkIcon = link.icon;
            return (
                <Link
                key={link.name}
                href={link.href}
                className={`flex h-[48px] grow items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-sky-100 hover:text-blue-600 md:flex-none md:justify-start md:p-2 md:px-3 ${
                    pathname === link.href ? 'bg-sky-100 text-blue-600' : ''
                }`}>
                <LinkIcon className="w-6" />
                <p className="hidden md:block">{link.name}</p>
                </Link>
            );
            })}
        </div>
        <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex h-[48px] w-full grow items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-red-100 hover:text-red-600 md:flex-none md:justify-start md:p-2 md:px-3"
        >
            <LogOut className="w-6" />
            <p className="hidden md:block">Sign Out</p>
        </button>
      </div>
    </div>
  );
}
