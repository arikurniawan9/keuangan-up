'use client';

import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { ComponentType, useEffect } from 'react';

export default function withAdminAuth<P extends object>(Component: ComponentType<P>) {
  return function WithAdminAuth(props: P) {
    const { data: session, status } = useSession();

    useEffect(() => {
      if (status === 'unauthenticated') {
        redirect('/login');
      }
      if (status === 'authenticated' && session?.user?.role !== 'admin') {
        redirect('/'); // Redirect non-admins to the dashboard
      }
    }, [status, session]);

    if (status === 'loading' || session?.user?.role !== 'admin') {
      return <div className="flex items-center justify-center h-screen w-full">Checking permissions...</div>;
    }

    return <Component {...props} />;
  };
}
