"use server";

import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function updateProfile(formData: FormData) {
    try {
        const id = formData.get("id") as string;
        const fullName = formData.get("fullName") as string;
        const email = formData.get("email") as string;
        const dateOfBirth = formData.get("dateOfBirth") as string;
        const countryCode = formData.get("countryCode") as string;
        const phoneBody = formData.get("phoneNumber") as string;
        const phoneNumber = `${countryCode}${phoneBody}`;
        const instituteName = formData.get("instituteName") as string;
        const branch = formData.get("branch") as string;
        const studentClass = formData.get("class") as string;
        const semester = formData.get("semester") as string;
        const profilePicture = formData.get("profilePicture") as string | null;
        const rawStartDate = formData.get("attendanceStartDate") as string | null;
        const rawEndDate = formData.get("attendanceEndDate") as string | null;

        if (!id || !fullName || !email || !dateOfBirth || !phoneBody || !instituteName) {
            return { success: false, error: "Required fields are missing" };
        }

        // Handle attendance start date
        let parsedStartDate: Date | null | undefined = undefined;
        if (rawStartDate) {
            const dateObj = new Date(rawStartDate + 'T12:00:00Z');
            const semesterStart = new Date("2026-01-07T00:00:00Z");
            const now = new Date();
            if (dateObj > now) return { success: false, error: "Start date cannot be in the future." };
            if (dateObj < semesterStart) return { success: false, error: "Start date cannot be before Jan 7, 2026." };
            parsedStartDate = dateObj;
        } else if (rawStartDate === "") {
            parsedStartDate = null; // Clear it if empty
        }

        // Handle attendance end date
        let parsedEndDate: Date | null | undefined = undefined;
        if (rawEndDate) {
            const dateObj = new Date(rawEndDate + 'T12:00:00Z');
            const semesterEnd = new Date("2026-05-06T00:00:00Z");
            if (dateObj > semesterEnd) return { success: false, error: "End date cannot be after May 6, 2026." };
            parsedEndDate = dateObj;
        } else if (rawEndDate === "") {
            parsedEndDate = null; // Clear it if empty
        }

        const updatedUser = await prisma.user.update({
            where: { id },
            data: {
                fullName,
                email,
                dateOfBirth: new Date(dateOfBirth),
                phoneNumber,
                instituteName,
                branch,
                class: studentClass,
                semester,
                ...(profilePicture && { profilePicture }),
                ...(parsedStartDate !== undefined && { attendanceStartDate: parsedStartDate }),
                ...(parsedEndDate !== undefined && { attendanceEndDate: parsedEndDate }),
            }
        });

        // Revalidate profile page
        revalidatePath("/dashboard/profile");

        return {
            success: true,
            user: {
                id: updatedUser.id,
                role: updatedUser.role,
                fullName: updatedUser.fullName,
                profilePicture: updatedUser.profilePicture,
            }
        };
    } catch (error) {
        console.error("Profile update error:", error);
        return { success: false, error: "Failed to update profile" };
    }
}

export async function getUserProfile(id: string) {
    try {
        const user = await prisma.user.findUnique({
            where: { id }
        });
        if (!user) return { success: false, error: "User not found" };
        return { success: true, user };
    } catch (error) {
        console.error("Fetch profile error:", error);
        return { success: false, error: "Failed to fetch profile" };
    }
}

import bcrypt from "bcryptjs";

export async function verifyDeleteCredentials(userId: string, rollNumber: string, phone: string, passwordAttempt: string) {
    try {
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) return { success: false, error: "User not found" };

        if (user.rollNumber !== rollNumber) {
            return { success: false, error: "Incorrect Roll Number." };
        }

        const cleanUserPhone = (user.phoneNumber ?? '').replace(/\D/g, '').slice(-10);
        const cleanInputPhone = phone.replace(/\D/g, '').slice(-10);

        if (cleanUserPhone !== cleanInputPhone) {
            return { success: false, error: "Incorrect Phone Number." };
        }

        const isPasswordValid = await bcrypt.compare(passwordAttempt, user.password);

        if (!isPasswordValid) {
            return { success: false, error: "Incorrect Password." };
        }

        return { success: true };

    } catch (error) {
        console.error("verify delete creds error:", error);
        return { success: false, error: "Verification failed. Please try again." };
    }
}

export async function updateAttendanceStartDate(userId: string, dateStr: string | null) {
    try {
        if (dateStr) {
            const dateObj = new Date(dateStr + 'T12:00:00Z');
            const semesterStart = new Date("2026-01-07T00:00:00Z");
            const now = new Date();

            if (dateObj > now) {
                return { success: false, error: "Start date cannot be in the future." };
            }
            if (dateObj < semesterStart) {
                return { success: false, error: "Start date cannot be before the semester start (Jan 7, 2026)." };
            }

            await prisma.user.update({
                where: { id: userId },
                data: { attendanceStartDate: dateObj }
            });
        } else {
            await prisma.user.update({
                where: { id: userId },
                data: { attendanceStartDate: null }
            });
        }

        revalidatePath("/dashboard/profile");
        revalidatePath("/dashboard/attendance");
        revalidatePath("/dashboard/attendance/course-wise");
        return { success: true };
    } catch (error) {
        console.error("Update start date error:", error);
        return { success: false, error: "Failed to update start date" };
    }
}
