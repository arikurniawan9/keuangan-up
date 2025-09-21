import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== 'admin') {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 20;
    const offset = (page - 1) * limit;

    const userId = searchParams.get("userId");
    const action = searchParams.get("action");
    const date_from = searchParams.get("date_from");
    const date_to = searchParams.get("date_to");

    const where: any = {};
    if (userId) where.userId = userId;
    if (action) where.action = action;
    if (date_from) where.createdAt = { ...where.createdAt, gte: new Date(date_from) };
    if (date_to) where.createdAt = { ...where.createdAt, lte: new Date(date_to) };

    const logs = await db.activityLog.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: { name: true }
        }
      }
    });

    const totalLogs = await db.activityLog.count({ where });

    return NextResponse.json({
      data: logs,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(totalLogs / limit),
        totalRecords: totalLogs,
      }
    });

  } catch (error) {
    console.error("[ACTIVITY_LOGS_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
