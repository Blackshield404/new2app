"use server";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function signupUser(formData: FormData) {
    try {
        const fullName = formData.get("fullName") as string;
        const rollNumber = formData.get("rollNumber") as string;
        const email = formData.get("email") as string;
        const dateOfBirth = formData.get("dateOfBirth") as string;
        const countryCode = formData.get("countryCode") as string;
        const phoneBody = formData.get("phoneNumber") as string;
        const phoneNumber = `${countryCode}${phoneBody}`;
        const instituteName = formData.get("instituteName") as string;
        const branch = formData.get("branch") as string;
        const studentClass = formData.get("class") as string;
        const semester = formData.get("semester") as string;
        const password = formData.get("password") as string;

        if (!fullName || !rollNumber || !email || !dateOfBirth || !phoneNumber || !instituteName || !password) {
            return { success: false, error: "All fields are required" };
        }

        // Check existing
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { email },
                    { rollNumber },
                    { phoneNumber }
                ]
            }
        });

        if (existingUser) {
            if (existingUser.email === email) return { success: false, error: "Email already registered" };
            if (existingUser.rollNumber === rollNumber) return { success: false, error: "Roll Number already registered" };
            if (existingUser.phoneNumber === phoneNumber) return { success: false, error: "Phone Number already registered" };
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                fullName,
                rollNumber,
                email,
                dateOfBirth: new Date(dateOfBirth),
                phoneNumber,
                instituteName,
                branch,
                class: studentClass,
                semester,
                password: hashedPassword,
                role: "STUDENT"
            }
        });

        // We'll handle auth session via cookies in a separate utility or middleware
        // For now, return success to trigger auto-login client-side redirect

        return {
            success: true,
            user: {
                id: user.id,
                role: user.role,
                fullName: user.fullName,
            }
        };
    } catch (error) {
        console.error("Signup error:", error);
        return { success: false, error: "An unexpected error occurred during signup" };
    }
}
