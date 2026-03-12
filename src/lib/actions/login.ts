"use server";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

const prisma = new PrismaClient();

export async function loginUser(formData: FormData) {
    try {
        const rollNumber = formData.get("rollNumber") as string;
        const password = formData.get("password") as string;
        const isAdmin = formData.get("isAdmin") === "true"; // Simple toggle for admin vs student login

        if (!rollNumber || !password) {
            return { success: false, error: "Credentials required" };
        }

        const user = await prisma.user.findFirst({
            where: {
                rollNumber: rollNumber,
                role: isAdmin ? "ADMIN" : "STUDENT"
            }
        });

        if (!user) {
            return { success: false, error: "Invalid credentials" };
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return { success: false, error: "Invalid credentials" };
        }

        // Pseudo-cookie auth for now. Replace with NextAuth/IronSession in prod.
        (await cookies()).set("userId", user.id, { secure: true, httpOnly: true });

        return {
            success: true,
            user: {
                id: user.id,
                role: user.role,
                fullName: user.fullName,
            }
        };
    } catch (error) {
        console.error("Login error:", error);
        return { success: false, error: "An unexpected error occurred during login" };
    }
}
