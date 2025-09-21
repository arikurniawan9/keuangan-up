'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import withAuth from '@/components/withAuth';
import useSWR, { mutate } from 'swr';
import { PlusCircle, Edit, Trash2, FileDown } from 'lucide-react';
import Modal from '@/components/Modal';
import { useDebounce } from 'use-debounce';

const fetcher = (url: string) => fetch(url).then(res => res.json());

// Reusable Transaction Form
function TransactionForm({ transaction, onFormSubmit, onCancel }: { transaction?: any, onFormSubmit: () => void, onCancel: () => void }) {
    const { data: categories } = useSWR('/api/categories', fetcher);
    const [formData, setFormData] = useState({
        type: transaction?.type || 'out',
        amount: transaction?.amount || '',
        date: transaction ? new Date(transaction.date).toISOString().substring(0, 10) : new Date().toISOString().substring(0, 10),
        categoryId: transaction?.categoryId || '',
        description: transaction?.description || '',
    });
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const apiUrl = transaction ? `/api/transactions/${transaction.id}` : '/api/transactions';
        const method = transaction ? 'PUT' : 'POST';
        
        const submissionData = {
            ...formData,
            amount: parseFloat(formData.amount),
            date: new Date(formData.date).toISOString(),
        };

        const res = await fetch(apiUrl, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submissionData) });

        if (res.ok) {
            mutate((key) => typeof key === 'string' && key.startsWith('/api/transactions'));
            onFormSubmit();
        } else {
            const data = await res.json();
            setError(data.message || 'Failed to save transaction.');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium">Type</label>
                    <select name="type" value={formData.type} onChange={handleChange} className="input">
                        <option value="out">Outcome</option>
                        <option value="in">Income</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium">Amount</label>
                    <input type="number" name="amount" value={formData.amount} onChange={handleChange} className="input" required />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium">Date</label>
                    <input type="date" name="date" value={formData.date} onChange={handleChange} className="input" required />
                </div>
                <div>
                    <label className="block text-sm font-medium">Category</label>
                    <select name="categoryId" value={formData.categoryId} onChange={handleChange} className="input">
                        <option value="">Select Category</option>
                        {categories?.map((cat: any) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                    </select>
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} rows={3} className="input"></textarea>
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Transaction</button>
            </div>
        </form>
    );
}

function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ type: '', categoryId: '', date_from: '', date_to: '' });
  const [debouncedFilters] = useDebounce(filters, 500);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);

  const { data: categories } = useSWR('/api/categories', fetcher);

  const query = new URLSearchParams({ page: page.toString(), ...debouncedFilters }).toString();
  const { data, error } = useSWR(`/api/transactions?${query}`, fetcher);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleOpenModal = (tx: any = null) => {
    setSelectedTx(tx);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTx(null);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure?')) {
        await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
        mutate((key) => typeof key === 'string' && key.startsWith('/api/transactions'));
    }
  };

  const handleExport = (format: 'xlsx' | 'pdf') => {
    const exportQuery = new URLSearchParams(debouncedFilters).toString();
    window.open(`/api/reports/export.${format}?${exportQuery}`, '_blank');
  };

  const formatCurrency = (value: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(value);

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-2">
        <h1 className="text-3xl font-bold">Transactions</h1>
        <div className="flex gap-2 flex-wrap">
            <button onClick={() => handleExport('xlsx')} className="btn-secondary flex items-center gap-2"> <FileDown className="w-4 h-4"/>Excel</button>
            <button onClick={() => handleExport('pdf')} className="btn-secondary flex items-center gap-2"><FileDown className="w-4 h-4"/>PDF</button>
            <button onClick={() => handleOpenModal()} className="btn-primary flex items-center gap-2"><PlusCircle className="w-5 h-5" />New Transaction</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
        <input type="date" name="date_from" value={filters.date_from} onChange={handleFilterChange} className="input"/>
        <input type="date" name="date_to" value={filters.date_to} onChange={handleFilterChange} className="input"/>
        <select name="type" value={filters.type} onChange={handleFilterChange} className="input">
            <option value="">All Types</option>
            <option value="in">Income</option>
            <option value="out">Outcome</option>
        </select>
        <select name="categoryId" value={filters.categoryId} onChange={handleFilterChange} className="input">
            <option value="">All Categories</option>
            {categories?.map((cat: any) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
        </select>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
              <tr>
                <th className="px-6 py-3">Date</th><th className="px-6 py-3">Type</th><th className="px-6 py-3">Amount</th><th className="px-6 py-3">Category</th><th className="px-6 py-3">Created By</th><th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {error ? (<tr><td colSpan={6} className="text-center py-4 text-red-500">Failed to load data.</td></tr>) : 
              !data ? (<tr><td colSpan={6} className="text-center py-4">Loading...</td></tr>) : (
                data.data.map((tx: any) => (
                  <tr key={tx.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4">{new Date(tx.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs font-medium ${tx.type === 'in' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{tx.type === 'in' ? 'Income' : 'Outcome'}</span></td>
                    <td className="px-6 py-4 font-medium">{formatCurrency(tx.amount)}</td>
                    <td className="px-6 py-4">{tx.category?.name || 'N/A'}</td>
                    <td className="px-6 py-4">{tx.createdBy.name}</td>
                    <td className="px-6 py-4 flex gap-2">
                      <button onClick={() => handleOpenModal(tx)} className="text-blue-600 hover:text-blue-800"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(tx.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data && data.pagination && (
            <div className="flex justify-between items-center mt-4">
                <span className="text-sm text-gray-700">Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.totalRecords} records)</span>
                <div className="flex gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={data.pagination.page <= 1} className="btn-secondary">Previous</button>
                    <button onClick={() => setPage(p => p + 1)} disabled={data.pagination.page >= data.pagination.totalPages} className="btn-secondary">Next</button>
                </div>
            </div>
        )}
      </div>
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={selectedTx ? 'Edit Transaction' : 'New Transaction'}>
        <TransactionForm transaction={selectedTx} onFormSubmit={handleCloseModal} onCancel={handleCloseModal} />
      </Modal>
    </Layout>
  );
}

export default withAuth(TransactionsPage);