"use server";

import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

// This would normally use cookies/session to get the user ID
// For this prototype, we'll pass the userId explicitly from the client

export async function addTimetablePeriod(data: {
    userId: string;
    dayOfWeek: string;
    startTime: string; // HH:MM
    endTime: string;   // HH:MM
    courseCode: string;
    courseName: string;
    room?: string;
    id?: string; // Optional ID for editing
    isCombined?: boolean;
    subjectGroupId?: string;
}) {
    try {
        // Basic validation
        if (data.dayOfWeek === "SUNDAY") {
            return { success: false, error: "Sunday is a fixed Holiday" };
        }
        // Convert HH:MM to minutes since midnight for accurate comparison
        const parseTime = (timeStr: string) => {
            const [hours, minutes] = timeStr.split(':').map(Number);
            return hours * 60 + minutes;
        };

        const startMins = parseTime(data.startTime);
        const endMins = parseTime(data.endTime);

        if (startMins >= endMins) {
            return { success: false, error: "Start time must be before end time" };
        }

        // Check for overlaps on the same day for this user
        const existingPeriods = await prisma.timetablePeriod.findMany({
            where: {
                userId: data.userId,
                dayOfWeek: data.dayOfWeek,
                // Exclude the current period if we are editing
                id: {
                    not: data.id || undefined
                }
            }
        });

        const hasOverlap = existingPeriods.some((p) => {
            const pStart = parseTime(p.startTime);
            const pEnd = parseTime(p.endTime);
            return (startMins >= pStart && startMins < pEnd) ||
                (endMins > pStart && endMins <= pEnd) ||
                (startMins <= pStart && endMins >= pEnd);
        });

        if (hasOverlap) {
            return { success: false, error: "This period overlaps with an existing class" };
        }

        // Ensure subject exists or create it
        const subject = await prisma.subject.upsert({
            where: {
                userId_courseCode: {
                    userId: data.userId,
                    courseCode: data.courseCode
                }
            },
            update: {
                courseName: data.courseName,
                isCombined: data.isCombined ?? false,
                subjectGroupId: data.subjectGroupId || null
            },
            create: {
                userId: data.userId,
                courseCode: data.courseCode,
                courseName: data.courseName,
                isCombined: data.isCombined ?? false,
                subjectGroupId: data.subjectGroupId || null
            }
        });

        if (data.id) {
            // Fetch old period to check subject change
            const oldPeriod = await prisma.timetablePeriod.findUnique({ where: { id: data.id } });

            // Update existing period
            const period = await prisma.timetablePeriod.update({
                where: { id: data.id },
                data: {
                    subjectId: subject.id,
                    dayOfWeek: data.dayOfWeek,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    room: data.room || null
                },
                include: {
                    subject: true
                }
            });

            // Cleanup old orphaned subject if changed
            if (oldPeriod && oldPeriod.subjectId !== subject.id) {
                const oldSubject = await prisma.subject.findUnique({
                    where: { id: oldPeriod.subjectId },
                    include: { _count: { select: { timetablePeriods: true, attendanceRecords: true } } }
                });
                if (oldSubject && oldSubject._count.timetablePeriods === 0 && oldSubject._count.attendanceRecords === 0) {
                    await prisma.subject.delete({ where: { id: oldPeriod.subjectId } });
                }
            }

            revalidatePath("/dashboard/timetable");
            return { success: true, period };
        } else {
            // Create new period
            const period = await prisma.timetablePeriod.create({
                data: {
                    userId: data.userId,
                    subjectId: subject.id,
                    dayOfWeek: data.dayOfWeek,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    room: data.room || null
                },
                include: {
                    subject: true
                }
            });
            revalidatePath("/dashboard/timetable");
            return { success: true, period };
        }

    } catch (error) {
        console.error("Timetable add/edit error:", error);
        return { success: false, error: "Failed to save period" };
    }
}

export async function getTimetable(userId: string) {
    try {
        const periods = await prisma.timetablePeriod.findMany({
            where: { userId },
            include: { subject: true },
            orderBy: [
                { dayOfWeek: 'asc' },
                { startTime: 'asc' }
            ]
        });
        return { success: true, periods };
    } catch {
        return { success: false, error: "Failed to load timetable" };
    }
}

export async function deleteTimetablePeriod(periodId: string) {
    try {
        const period = await prisma.timetablePeriod.findUnique({ where: { id: periodId } });
        if (!period) return { success: false, error: "Period not found" };

        await prisma.timetablePeriod.delete({
            where: { id: periodId }
        });

        // Cleanup orphaned subject
        const subject = await prisma.subject.findUnique({
            where: { id: period.subjectId },
            include: { _count: { select: { timetablePeriods: true, attendanceRecords: true } } }
        });
        if (subject && subject._count.timetablePeriods === 0 && subject._count.attendanceRecords === 0) {
            await prisma.subject.delete({ where: { id: period.subjectId } });
        }

        revalidatePath("/dashboard/timetable");
        return { success: true };
    } catch {
        return { success: false, error: "Failed to delete period" };
    }
}

export async function getTimetableWithAttendance(userId: string, dateStr: string) {
    try {
        const [y, m, d] = dateStr.split('-');
        const targetDateObj = new Date(Number(y), Number(m) - 1, Number(d));
        const dayOfWeekStr = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][targetDateObj.getDay()];

        // Get periods for this day
        const periods = await prisma.timetablePeriod.findMany({
            where: { userId, dayOfWeek: dayOfWeekStr },
            include: { subject: true },
            orderBy: [
                { startTime: 'asc' }
            ]
        });

        // Setup boundary for the exact date
        const startOfDay = new Date(targetDateObj);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDateObj);
        endOfDay.setHours(23, 59, 59, 999);

        // Get attendance records for this date
        const records = await prisma.attendanceRecord.findMany({
            where: {
                userId,
                date: {
                    gte: startOfDay,
                    lte: endOfDay
                }
            }
        });

        // Map status onto periods by matching subjectId
        const augmentedPeriods = periods.map((p) => {
            const record = records.find((r) => r.subjectId === p.subjectId);
            let status = "UNMARKED";
            if (record) {
                status = record.status; // PRESENT, ABSENT, SUSPENDED
            }
            return {
                ...p,
                attendanceStatus: status
            };
        });

        return { success: true, periods: augmentedPeriods };
    } catch (error) {
        console.error("Failed to load timetable with attendance:", error);
        return { success: false, error: "Failed to load data" };
    }
}
