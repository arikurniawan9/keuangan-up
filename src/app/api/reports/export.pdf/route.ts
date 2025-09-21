import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import PDFDocument from 'pdfkit';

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
      include: { category: true },
    });

    const doc = new PDFDocument({ margin: 50 });
    const buffers: any[] = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {});

    // Title
    doc.fontSize(18).font('Helvetica-Bold').text('Transaction Report', { align: 'center' });
    doc.moveDown();

    // Table Header
    const tableTop = doc.y;
    const itemX = 50;
    const dateX = 50;
    const typeX = 150;
    const categoryX = 220;
    const amountX = 450;

    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Date', dateX, tableTop);
    doc.text('Type', typeX, tableTop);
    doc.text('Category', categoryX, tableTop);
    doc.text('Amount', amountX, tableTop, { align: 'right' });
    doc.moveTo(itemX, doc.y).lineTo(550, doc.y).stroke();
    doc.font('Helvetica');

    // Table Rows
    transactions.forEach(tx => {
        doc.moveDown(0.5);
        const y = doc.y;
        doc.text(tx.date.toISOString().split('T')[0], dateX, y);
        doc.text(tx.type === 'in' ? 'Income' : 'Outcome', typeX, y);
        doc.text(tx.category?.name || 'N/A', categoryX, y, { width: 220, ellipsis: true });
        doc.text(Number(tx.amount).toFixed(2), amountX, y, { align: 'right' });
        doc.moveTo(itemX, doc.y + 15).lineTo(550, doc.y + 15).stroke();
    });

    doc.end();

    // Wait for the buffer to be filled
    await new Promise(resolve => doc.on('end', resolve));
    const pdfBuffer = Buffer.concat(buffers);

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="transactions.pdf"',
      },
    });

  } catch (error) {
    console.error("[REPORTS_EXPORT_PDF_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
