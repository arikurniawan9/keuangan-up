import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const transactionSchema = z.object({
  type: z.enum(['in', 'out']),
  amount: z.number().positive(),
  date: z.string().datetime(),
  categoryId: z.string().uuid().optional().nullable(),
  description: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 20;
    const offset = (page - 1) * limit;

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
      take: limit,
      skip: offset,
      orderBy: {
        date: 'desc',
      },
      include: {
        category: true,
        createdBy: {
          select: { name: true }
        }
      }
    });

    const totalTransactions = await db.transaction.count({ where });

    return NextResponse.json({
      data: transactions,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(totalTransactions / limit),
        totalRecords: totalTransactions,
      }
    });

  } catch (error) {
    console.error("[TRANSACTIONS_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const json = await req.json();
    const body = transactionSchema.parse(json);

    const transaction = await db.transaction.create({
      data: {
        ...body,
        createdById: session.user.id,
      },
    });

    return NextResponse.json(transaction, { status: 201 });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return new NextResponse(JSON.stringify(error.issues), { status: 400 });
    }
    console.error("[TRANSACTIONS_POST]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
