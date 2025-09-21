import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

// Handler to update a user
export async function PUT(req: Request, { params }: { params: { userId: string } }) {
    try {
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== 'admin') {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const { name, email, role } = await req.json();
        if (!name || !email || !role) {
            return new NextResponse("Missing required fields", { status: 400 });
        }

        const updatedUser = await db.user.update({
            where: { id: params.userId },
            data: { name, email, role },
        });

        const { password: _, ...userWithoutPassword } = updatedUser;
        return NextResponse.json(userWithoutPassword);

    } catch (error) {
        console.error("[USER_PUT]", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}

// Handler to delete a user
export async function DELETE(req: Request, { params }: { params: { userId: string } }) {
    try {
        const session = await getServerSession(authOptions);
        if (session?.user?.role !== 'admin') {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        // Prevent admin from deleting themselves
        if (session.user.id === params.userId) {
            return new NextResponse("Admin cannot delete themselves", { status: 400 });
        }

        // Prisma will throw an error if the user has related records (transactions, logs)
        // This is a safe default to prevent data integrity issues.
        await db.user.delete({ where: { id: params.userId } });

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        console.error("[USER_DELETE]", error);
        // Check for Prisma error for foreign key constraint violation
        if ((error as any).code === 'P2003') {
            return new NextResponse("Cannot delete user. They have existing transactions or activity logs.", { status: 409 });
        }
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}
