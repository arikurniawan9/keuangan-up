'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import withAdminAuth from '@/components/withAdminAuth';
import useSWR from 'swr';
import { useDebounce } from 'use-debounce';

const fetcher = (url: string) => fetch(url).then(res => res.json());

function ActivityLogsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ userId: '', action: '' });
  const [debouncedFilters] = useDebounce(filters, 500);

  const { data: usersData } = useSWR('/api/users', fetcher);

  const query = new URLSearchParams({
    page: page.toString(),
    ...debouncedFilters
  }).toString();

  const { data, error } = useSWR(`/api/activity-logs?${query}`, fetcher);

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Activity Logs</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <select name="userId" value={filters.userId} onChange={handleFilterChange} className="input">
            <option value="">All Users</option>
            {usersData?.map((user: any) => (
                <option key={user.id} value={user.id}>{user.name}</option>
            ))}
        </select>
        <select name="action" value={filters.action} onChange={handleFilterChange} className="input">
            <option value="">All Actions</option>
            <option value="login">Login</option>
            <option value="create_transaction">Create Transaction</option>
            {/* Add other actions as they are implemented */}
        </select>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Action</th>
                <th className="px-6 py-3">Resource</th>
                <th className="px-6 py-3">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={5} className="text-center py-4">Loading...</td></tr>
              ) : (
                data.data.map((log: any) => (
                  <tr key={log.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="px-6 py-4">{log.user?.name || 'System'}</td>
                    <td className="px-6 py-4">{log.action}</td>
                    <td className="px-6 py-4 font-mono text-xs">{log.resourceType ? `${log.resourceType}:${log.resourceId}` : 'N/A'}</td>
                    <td className="px-6 py-4">{log.ipAddress}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && data.pagination && (
            <div className="flex justify-between items-center mt-4">
                <span className="text-sm text-gray-700">
                    Page {data.pagination.page} of {data.pagination.totalPages}
                </span>
                <div className="flex gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={data.pagination.page <= 1} className="btn-secondary">Previous</button>
                    <button onClick={() => setPage(p => p + 1)} disabled={data.pagination.page >= data.pagination.totalPages} className="btn-secondary">Next</button>
                </div>
            </div>
        )}
      </div>
    </Layout>
  );
}

export default withAdminAuth(ActivityLogsPage);
