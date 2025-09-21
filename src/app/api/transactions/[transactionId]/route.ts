import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const transactionSchema = z.object({
  type: z.enum(['in', 'out']).optional(),
  amount: z.number().positive().optional(),
  date: z.string().datetime().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  description: z.string().optional().nullable(),
});

async function getTransaction(transactionId: string) {
    return await db.transaction.findUnique({
        where: { id: transactionId },
    });
}

export async function PUT(
  req: Request,
  { params }: { params: { transactionId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const transaction = await getTransaction(params.transactionId);
    if (!transaction) {
      return new NextResponse("Transaction not found", { status: 404 });
    }

    if (session.user.role !== 'admin' && transaction.createdById !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const json = await req.json();
    const body = transactionSchema.parse(json);

    const updatedTransaction = await db.transaction.update({
      where: { id: params.transactionId },
      data: body,
    });

    return NextResponse.json(updatedTransaction);

  } catch (error) {
    if (error instanceof z.ZodError) {
      return new NextResponse(JSON.stringify(error.issues), { status: 400 });
    }
    console.error("[TRANSACTION_PUT]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { transactionId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const transaction = await getTransaction(params.transactionId);
    if (!transaction) {
      return new NextResponse("Transaction not found", { status: 404 });
    }

    if (session.user.role !== 'admin' && transaction.createdById !== session.user.id) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    await db.transaction.delete({ where: { id: params.transactionId } });

    return new NextResponse(null, { status: 204 });

  } catch (error) {
    console.error("[TRANSACTION_DELETE]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
