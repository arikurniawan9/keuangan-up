import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const categories = await db.category.findMany({
      orderBy: {
        name: 'asc',
      }
    });

    return NextResponse.json(categories);

  } catch (error) {
    console.error("[CATEGORIES_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { name } = await req.json();

    if (!name) {
      return new NextResponse("Name is required", { status: 400 });
    }

    const existingCategory = await db.category.findFirst({
        where: { name: { equals: name, mode: 'insensitive' } }
    });

    if (existingCategory) {
        return new NextResponse("Category with this name already exists", { status: 409 });
    }

    const category = await db.category.create({
      data: {
        name,
        createdBy: session.user.id,
      },
    });

    return NextResponse.json(category, { status: 201 });

  } catch (error) {
    console.error("[CATEGORIES_POST]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
