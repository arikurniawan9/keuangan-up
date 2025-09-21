import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import ExcelJS from 'exceljs';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const categoryId = searchParams.get("category");
    const date_from = searchParams.get("date_from");
    const date_to = searchParams.get("date_to");

    const where: any = {};
    if (type) where.type = type;
    if (categoryId) where.categoryId = categoryId;
    if (date_from) where.date = { ...where.date, gte: new Date(date_from) };
    if (date_to) where.date = { ...where.date, lte: new Date(date_to) };

    const transactions = await db.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
      include: { category: true, createdBy: { select: { name: true } } },
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Transactions');

    worksheet.columns = [
      { header: 'Date', key: 'date', width: 15, style: { numFmt: 'yyyy-mm-dd' } },
      { header: 'Type', key: 'type', width: 10 },
      { header: 'Amount', key: 'amount', width: 15, style: { numFmt: '#,##0.00' } },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Description', key: 'description', width: 30 },
      { header: 'Created By', key: 'createdBy', width: 20 },
    ];

    worksheet.getRow(1).font = { bold: true };

    transactions.forEach(tx => {
      worksheet.addRow({
        date: tx.date,
        type: tx.type === 'in' ? 'Income' : 'Outcome',
        amount: Number(tx.amount),
        category: tx.category?.name || 'N/A',
        description: tx.description,
        createdBy: tx.createdBy.name,
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="transactions.xlsx"',
      },
    });

  } catch (error) {
    console.error("[REPORTS_EXPORT_XLSX_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
