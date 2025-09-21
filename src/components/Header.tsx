'use client';

import { useSession, signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';

export default function Header() {
  const { data: session } = useSession();

  return (
    <header className="flex items-center justify-between w-full p-4 bg-white border-b md:hidden">
      <h1 className="text-lg font-semibold">Keuangan UP</h1>
      <div className="flex items-center gap-4">
        <span className="text-sm">{session?.user?.name}</span>
        <button onClick={() => signOut({ callbackUrl: '/login' })} className="text-gray-600 hover:text-red-600">
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
