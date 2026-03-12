"use server";

import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";
import fs from "fs";

const prisma = new PrismaClient();

export async function toggleHoliday(data: {
    userId: string;
    dateStr: string; // YYYY-MM-DD
    reason?: string;
}) {
    try {
        const [y, m, d] = data.dateStr.split('-');
        const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
        dateObj.setHours(0, 0, 0, 0);

        // Check if holiday already exists
        const existing = await prisma.holiday.findFirst({
            where: {
                userId: data.userId,
                date: dateObj
            }
        });

        if (existing) {
            // Remove holiday
            await prisma.holiday.delete({ where: { id: existing.id } });
            fs.appendFileSync('tmp/holiday_log.txt', `Deleted holiday for ${dateObj.toISOString()}\n`);
            try { revalidatePath("/dashboard/timetable"); } catch { /* ignore */ }
            return { success: true, isHoliday: false };
        } else {
            // Mark as holiday
            await prisma.holiday.create({
                data: {
                    userId: data.userId,
                    date: dateObj,
                    reason: data.reason || null
                }
            });
            fs.appendFileSync('tmp/holiday_log.txt', `Created holiday for ${dateObj.toISOString()}\n`);
            try { revalidatePath("/dashboard/timetable"); } catch { /* ignore */ }
            return { success: true, isHoliday: true };
        }
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("Toggle holiday error:", error);
        fs.appendFileSync('tmp/holiday_log.txt', `Error: ${errorMessage}\n`);
        return { success: false, error: "Failed to toggle holiday" };
    }
}

export async function getHolidays(userId: string) {
    try {
        const holidays = await prisma.holiday.findMany({
            where: { userId },
            orderBy: { date: 'asc' }
        });
        return { success: true, holidays };
    } catch (error) {
        console.error("Get holidays error:", error);
        return { success: false, error: "Failed to load holidays" };
    }
}

export async function isHoliday(userId: string, dateStr: string) {
    try {
        const [y, m, d] = dateStr.split('-');
        const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
        dateObj.setHours(0, 0, 0, 0);

        const holiday = await prisma.holiday.findFirst({
            where: {
                userId,
                date: dateObj
            }
        });

        return { success: true, isHoliday: !!holiday, reason: holiday?.reason || null };
    } catch (error) {
        console.error("Check holiday error:", error);
        return { success: false, isHoliday: false, reason: null };
    }
}
