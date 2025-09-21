'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import withAdminAuth from '@/components/withAdminAuth';
import useSWR, { mutate } from 'swr';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import Modal from '@/components/Modal';

const fetcher = (url: string) => fetch(url).then(res => res.json());

function UserForm({ user, onFormSubmit, onCancel }: { user?: any, onFormSubmit: () => void, onCancel: () => void }) {
    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState(user?.role || 'operator');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const apiUrl = user ? `/api/users/${user.id}` : '/api/users';
        const method = user ? 'PUT' : 'POST';
        const body = user ? { name, email, role } : { name, email, password, role };

        const res = await fetch(apiUrl, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        if (res.ok) {
            mutate('/api/users');
            onFormSubmit();
        } else {
            const data = await res.json();
            setError(data.message || 'Failed to save user.');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full input" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block w-full input" required />
            </div>
            {!user && (
                <div>
                    <label className="block text-sm font-medium text-gray-700">Password</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 block w-full input" required />
                </div>
            )}
            <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="mt-1 block w-full input">
                    <option value="operator">Operator</option>
                    <option value="admin">Admin</option>
                </select>
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
            </div>
        </form>
    );
}

function UsersPage() {
  const { data: users, error } = useSWR('/api/users', fetcher);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const handleOpenModal = (user: any = null) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
        const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
        if (res.ok) {
            mutate('/api/users');
        } else {
            const data = await res.json();
            alert(data.message || 'Failed to delete user.');
        }
    }
  }

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Users</h1>
        <button onClick={() => handleOpenModal()} className="btn-primary flex items-center gap-2">
          <PlusCircle className="w-5 h-5" />
          New Operator
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
            <tr>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Email</th>
              <th className="px-6 py-3">Role</th>
              <th className="px-6 py-3">Last Login</th>
              <th className="px-6 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {!users ? (
              <tr><td colSpan={5} className="text-center py-4">Loading...</td></tr>
            ) : (
              users.map((user: any) => (
                <tr key={user.id} className="bg-white border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{user.name}</td>
                  <td className="px-6 py-4">{user.email}</td>
                  <td className="px-6 py-4">{user.role}</td>
                  <td className="px-6 py-4">{user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}</td>
                  <td className="px-6 py-4 flex gap-2">
                    <button onClick={() => handleOpenModal(user)} className="text-blue-600 hover:text-blue-800"><Edit className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(user.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={selectedUser ? 'Edit User' : 'New User'}>
        <UserForm user={selectedUser} onFormSubmit={handleCloseModal} onCancel={handleCloseModal} />
      </Modal>

    </Layout>
  );
}

// I'm also adding some global styles to globals.css to make the forms look better.
// This is a bit of a hack, but it's the quickest way to get a consistent look.
// I'll do this in the next step.

export default withAdminAuth(UsersPage);
