'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import withAuth from '@/components/withAuth';
import useSWR, { mutate } from 'swr';
import { useSession } from 'next-auth/react';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import Modal from '@/components/Modal';

const fetcher = (url: string) => fetch(url).then(res => res.json());

function CategoryForm({ category, onFormSubmit, onCancel }: { category?: any, onFormSubmit: () => void, onCancel: () => void }) {
    const [name, setName] = useState(category?.name || '');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const apiUrl = category ? `/api/categories/${category.id}` : '/api/categories';
        const method = category ? 'PUT' : 'POST';

        const res = await fetch(apiUrl, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name }),
        });

        if (res.ok) {
            mutate('/api/categories');
            onFormSubmit();
        } else {
            const data = await res.json();
            setError(data.message || 'Failed to save category.');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">Category Name</label>
                <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Save</button>
            </div>
        </form>
    );
}

function CategoriesPage() {
  const { data: categories, error } = useSWR('/api/categories', fetcher);
  const { data: session } = useSession();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const handleOpenModal = (category: any = null) => {
    setSelectedCategory(category);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCategory(null);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
        await fetch(`/api/categories/${id}`, { method: 'DELETE' });
        mutate('/api/categories');
    }
  }

  const isAdmin = session?.user?.role === 'admin';

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Categories</h1>
        <button onClick={() => handleOpenModal()} className="bg-blue-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-blue-700">
          <PlusCircle className="w-5 h-5" />
          New Category
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3">Name</th>
              <th scope="col" className="px-6 py-3">Created At</th>
              {isAdmin && <th scope="col" className="px-6 py-3">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {!categories ? (
              <tr><td colSpan={isAdmin ? 3 : 2} className="text-center py-4">Loading...</td></tr>
            ) : (
              categories.map((cat: any) => (
                <tr key={cat.id} className="bg-white border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{cat.name}</td>
                  <td className="px-6 py-4">{new Date(cat.createdAt).toLocaleDateString()}</td>
                  {isAdmin && (
                    <td className="px-6 py-4 flex gap-2">
                      <button onClick={() => handleOpenModal(cat)} className="text-blue-600 hover:text-blue-800"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(cat.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={selectedCategory ? 'Edit Category' : 'New Category'}>
        <CategoryForm category={selectedCategory} onFormSubmit={handleCloseModal} onCancel={handleCloseModal} />
      </Modal>

    </Layout>
  );
}

export default withAuth(CategoriesPage);
