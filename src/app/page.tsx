'use client';

import Layout from '@/components/Layout';
import withAuth from '@/components/withAuth';
import useSWR from 'swr';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingUp, TrendingDown } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then(res => res.json());

function Dashboard() {
  const { data, error } = useSWR('/api/reports/summary', fetcher);

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(value);

  if (error) return <Layout><div>Failed to load dashboard data.</div></Layout>;
  if (!data) return <Layout><div>Loading...</div></Layout>;

  return (
    <Layout>
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      <div className="grid gap-6 mb-8 md:grid-cols-3">
        <DashboardCard title="Current Balance" value={formatCurrency(data.balance)} icon={DollarSign} />
        <DashboardCard title="Income (This Month)" value={formatCurrency(data.totalInThisMonth)} icon={TrendingUp} color="green" />
        <DashboardCard title="Outcome (This Month)" value={formatCurrency(data.totalOutThisMonth)} icon={TrendingDown} color="red" />
      </div>

      <h2 className="text-2xl font-bold mb-4">Monthly Overview (Last 12 Months)</h2>
      <div className="w-full h-96 bg-white p-4 rounded-lg shadow">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.monthlyAggregates}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(value) => new Intl.NumberFormat('id-ID', { notation: 'compact' }).format(value as number)} />
            <Tooltip formatter={(value) => formatCurrency(value as number)} />
            <Legend />
            <Bar dataKey="in" fill="#22c55e" name="Income" />
            <Bar dataKey="out" fill="#ef4444" name="Outcome" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Layout>
  );
}

function DashboardCard({ title, value, icon: Icon, color }: {
    title: string;
    value: string;
    icon: React.ElementType;
    color?: 'green' | 'red';
}) {
    let iconColorClass = 'text-blue-500';
    if (color === 'green') iconColorClass = 'text-green-500';
    if (color === 'red') iconColorClass = 'text-red-500';

    return (
        <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
                <div className={`p-3 bg-gray-100 rounded-full mr-4 ${iconColorClass}`}>
                    <Icon className="w-6 h-6" />
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-600">{title}</p>
                    <p className="text-2xl font-semibold text-gray-900">{value}</p>
                </div>
            </div>
        </div>
    );
}

export default withAuth(Dashboard);