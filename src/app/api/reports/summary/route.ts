import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import {-  subMonths, startOfMonth, endOfMonth } from 'date-fns';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // 1. Current Balance
    const totalIn = await db.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'in' },
    });
    const totalOut = await db.transaction.aggregate({
      _sum: { amount: true },
      where: { type: 'out' },
    });
    const balance = (totalIn._sum.amount || 0) - (totalOut._sum.amount || 0);

    // 2. This Month's Totals
    const now = new Date();
    const startOfThisMonth = startOfMonth(now);
    const endOfThisMonth = endOfMonth(now);

    const totalInThisMonth = await db.transaction.aggregate({
        _sum: { amount: true },
        where: { type: 'in', date: { gte: startOfThisMonth, lte: endOfThisMonth } },
    });
    const totalOutThisMonth = await db.transaction.aggregate({
        _sum: { amount: true },
        where: { type: 'out', date: { gte: startOfThisMonth, lte: endOfThisMonth } },
    });

    // 3. Monthly Aggregates for the last 12 months
    const twelveMonthsAgo = startOfMonth(subMonths(now, 11));
    const monthlyData = await db.transaction.groupBy({
        by: ['type', 'date'],
        where: {
            date: { gte: twelveMonthsAgo },
        },
        _sum: { amount: true },
    });

    // Process data for charting
    const monthlyAggregates = Array.from({ length: 12 }).map((_, i) => {
        const date = subMonths(now, i);
        return {
            month: date.toLocaleString('default', { month: 'short' }) + ` '${date.getFullYear().toString().slice(-2)}`,
            in: 0,
            out: 0,
        };
    }).reverse();

    monthlyData.forEach(item => {
        const monthIndex = monthlyAggregates.findIndex(agg => agg.month === (item.date.toLocaleString('default', { month: 'short' }) + ` '${item.date.getFullYear().toString().slice(-2)}`));
        if (monthIndex !== -1) {
            if (item.type === 'in') {
                monthlyAggregates[monthIndex].in += Number(item._sum.amount);
            } else {
                monthlyAggregates[monthIndex].out += Number(item._sum.amount);
            }
        }
    });

    return NextResponse.json({
      balance,
      totalInThisMonth: totalInThisMonth._sum.amount || 0,
      totalOutThisMonth: totalOutThisMonth._sum.amount || 0,
      monthlyAggregates,
    });

  } catch (error) {
    console.error("[REPORTS_SUMMARY_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
