'use client';

import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { ComponentType, useEffect } from 'react';

export default function withAuth<P extends object>(Component: ComponentType<P>) {
  return function WithAuth(props: P) {
    const { data: session, status } = useSession();

    useEffect(() => {
      if (status === 'unauthenticated') {
        redirect('/login');
      }
    }, [status]);

    if (status === 'loading') {
      return <div className="flex items-center justify-center h-screen w-full">Loading session...</div>;
    }

    if (!session) {
        return null; // Or a loading spinner, based on UX preference
    }

    return <Component {...props} />;
  };
}
