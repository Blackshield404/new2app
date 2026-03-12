"use server";

import { PrismaClient } from "@prisma/client";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

// Configuration for thresholds
const WARNING_THRESHOLD = 75.0;
const DANGER_THRESHOLD = 70.0;

export async function markAttendance(data: {
    userId: string;
    subjectId: string;
    periodId?: string; // New field for specific slot tracking
    date: string; // ISO string 
    status: "PRESENT" | "ABSENT" | "UNMARKED";
}) {
    try {
        const recordDate = new Date(data.date + "T00:00:00"); // local midnight
        const semesterStart = new Date("2026-01-07T00:00:00");
        const semesterEnd = new Date("2026-05-06T23:59:59");

        if (recordDate < semesterStart || recordDate > semesterEnd) {
            return { success: false, error: "Attendance can only be marked between Jan 7 and May 6, 2026." };
        }

        // 1. Delete existing record for this user + subject + date
        await prisma.attendanceRecord.deleteMany({
            where: {
                userId: data.userId,
                subjectId: data.subjectId,
                date: recordDate
            }
        });

        // 2. Create the attendance record if NOT unmarked
        let record = null;
        if (data.status !== "UNMARKED") {
            record = await prisma.attendanceRecord.create({
                data: {
                    userId: data.userId,
                    subjectId: data.subjectId,
                    date: recordDate,
                    status: data.status
                }
            });
        }

        // 2. Recalculate Subject aggregates
        const subjectRecords = await prisma.attendanceRecord.findMany({
            where: { userId: data.userId, subjectId: data.subjectId }
        });

        const validSubjectRecords = subjectRecords.filter((r: { status: string }) => r.status !== "SUSPENDED");
        const totalSubjectClasses = validSubjectRecords.length;
        const attendedSubjectClasses = validSubjectRecords.filter((r: { status: string }) => r.status === "PRESENT").length;
        const subjectPercentage = totalSubjectClasses > 0 ? (attendedSubjectClasses / totalSubjectClasses) * 100 : 0;

        let riskStatus = "SAFE";
        if (subjectPercentage < DANGER_THRESHOLD) riskStatus = "DANGER";
        else if (subjectPercentage < WARNING_THRESHOLD) riskStatus = "WARNING";

        await prisma.subject.update({
            where: { id: data.subjectId },
            data: {
                totalHours: totalSubjectClasses,
                attendedHours: attendedSubjectClasses,
                percentage: subjectPercentage,
                riskStatus
            }
        });

        // 3. Recalculate Overall aggregates for User
        const allRecords = await prisma.attendanceRecord.findMany({
            where: { userId: data.userId }
        });

        const validAllRecords = allRecords.filter((r: { status: string }) => r.status !== "SUSPENDED");
        const totalHours = validAllRecords.length;
        const attendedHours = validAllRecords.filter((r: { status: string }) => r.status === "PRESENT").length;
        const overallPercentage = totalHours > 0 ? (attendedHours / totalHours) * 100 : 0;

        await prisma.user.update({
            where: { id: data.userId },
            data: {
                totalHours,
                attendedHours,
                overallPercentage
            }
        });

        // 4. Handle System-level Alerts
        if (overallPercentage < WARNING_THRESHOLD && totalHours >= 5) {
            // Create a system alert if no recent alert exists
            const recentAlert = await prisma.alert.findFirst({
                where: { userId: data.userId, isRead: false },
                orderBy: { createdAt: "desc" }
            });

            if (!recentAlert) {
                const alertType = overallPercentage < DANGER_THRESHOLD ? "DANGER" : "WARNING";
                const message = alertType === "DANGER"
                    ? `CRITICAL: Your total attendance has dropped to ${overallPercentage.toFixed(1)}%. Immediate action required.`
                    : `Warning: Your total attendance is at ${overallPercentage.toFixed(1)}%, which is below the 75% threshold.`;

                await prisma.alert.create({
                    data: {
                        userId: data.userId,
                        type: alertType,
                        message
                    }
                });
            }
        }

        revalidatePath("/dashboard");
        revalidatePath("/dashboard/attendance");

        return { success: true, record };

    } catch (error) {
        console.error("Attendance mark error:", error);
        return { success: false, error: "Failed to mark attendance" };
    }
}

export async function toggleSuspendClass(data: {
    userId: string;
    subjectId: string;
    periodId?: string;
    date: string;
}) {
    try {
        const recordDate = new Date(data.date + "T00:00:00"); // local midnight
        const semesterStart = new Date("2026-01-07T00:00:00");
        const semesterEnd = new Date("2026-05-06T23:59:59");

        if (recordDate < semesterStart || recordDate > semesterEnd) {
            return { success: false, error: "Classes can only be suspended between Jan 7 and May 6, 2026." };
        }

        // Find if already suspended for this user + subject + date
        const existing = await prisma.attendanceRecord.findFirst({
            where: {
                userId: data.userId,
                subjectId: data.subjectId,
                date: recordDate,
                status: "SUSPENDED"
            }
        });

        if (existing) {
            // Unsuspend: delete the SUSPENDED record
            await prisma.attendanceRecord.delete({
                where: { id: existing.id }
            });
        } else {
            // Suspend: delete any existing status record first, then create SUSPENDED
            await prisma.attendanceRecord.deleteMany({
                where: {
                    userId: data.userId,
                    subjectId: data.subjectId,
                    date: recordDate
                }
            });

            await prisma.attendanceRecord.create({
                data: {
                    userId: data.userId,
                    subjectId: data.subjectId,
                    date: recordDate,
                    status: "SUSPENDED"
                }
            });
        }

        // We must recalculate aggregates because we deleted/added a record
        // Call the identical logic used in markAttendance
        const subjectRecords = await prisma.attendanceRecord.findMany({
            where: { userId: data.userId, subjectId: data.subjectId }
        });

        const validSubjectRecords = subjectRecords.filter((r: { status: string }) => r.status !== "SUSPENDED");
        const totalSubjectClasses = validSubjectRecords.length;
        const attendedSubjectClasses = validSubjectRecords.filter((r: { status: string }) => r.status === "PRESENT").length;
        const subjectPercentage = totalSubjectClasses > 0 ? (attendedSubjectClasses / totalSubjectClasses) * 100 : 0;

        let riskStatus = "SAFE";
        if (subjectPercentage < DANGER_THRESHOLD) riskStatus = "DANGER";
        else if (subjectPercentage < WARNING_THRESHOLD) riskStatus = "WARNING";

        await prisma.subject.update({
            where: { id: data.subjectId },
            data: {
                totalHours: totalSubjectClasses,
                attendedHours: attendedSubjectClasses,
                percentage: subjectPercentage,
                riskStatus
            }
        });

        const allRecords = await prisma.attendanceRecord.findMany({
            where: { userId: data.userId }
        });

        const validAllRecords = allRecords.filter((r: { status: string }) => r.status !== "SUSPENDED");
        const totalHours = validAllRecords.length;
        const attendedHours = validAllRecords.filter((r: { status: string }) => r.status === "PRESENT").length;
        const overallPercentage = totalHours > 0 ? (attendedHours / totalHours) * 100 : 0;

        await prisma.user.update({
            where: { id: data.userId },
            data: {
                totalHours,
                attendedHours,
                overallPercentage
            }
        });

        revalidatePath("/dashboard");
        revalidatePath("/dashboard/timetable");

        return { success: true };
    } catch (error) {
        console.error("Toggle suspend error:", error);
        return { success: false, error: "Failed to update suspension status" };
    }
}

export async function getAttendanceBySubject(userId: string, startDate?: string, endDate?: string) {
    try {
        const dateFilter: { gte?: Date; lte?: Date } = {};
        if (startDate) {
            dateFilter.gte = new Date(startDate);
        }
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.lte = end;
        }

        const hasDateFilter = Object.keys(dateFilter).length > 0;

        const subjects = await prisma.subject.findMany({
            where: { userId },
            include: {
                attendanceRecords: hasDateFilter ? {
                    where: { date: dateFilter },
                    orderBy: { date: 'desc' }
                } : {
                    orderBy: { date: 'desc' }
                }
            },
            orderBy: { courseName: 'asc' }
        });

        if (hasDateFilter) {
            // Recalculate aggregates dynamically for the requested date range
            const filteredSubjects = subjects.map((subject: {
                attendanceRecords: { status: string, date: Date }[],
                courseName: string,
                courseCode: string,
                id: string,
                isCombined: boolean,
                subjectGroupId: string | null
            }) => {
                const validRecords = subject.attendanceRecords.filter((r: { status: string }) => r.status !== "SUSPENDED");
                const total = validRecords.length;
                const attended = validRecords.filter((r: { status: string }) => r.status === "PRESENT").length;
                const percentage = total > 0 ? (attended / total) * 100 : 0;

                let riskStatus = "SAFE";
                if (percentage < DANGER_THRESHOLD) riskStatus = "DANGER";
                else if (percentage < WARNING_THRESHOLD) riskStatus = "WARNING";

                return {
                    ...subject,
                    totalHours: total,
                    attendedHours: attended,
                    percentage: percentage,
                    riskStatus: riskStatus
                };
            });
            return { success: true, subjects: filteredSubjects };
        }

        return { success: true, subjects };
    } catch (error) {
        console.error("Failed to load subjects:", error);
        return { success: false, error: "Failed to load subjects" };
    }
}

export async function getDailyAttendance(userId: string, startDate?: string, endDate?: string) {
    try {
        const dateFilter: { gte?: Date; lte?: Date } = {};
        if (startDate) {
            dateFilter.gte = new Date(startDate);
        }
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.lte = end;
        }

        const whereClause: { userId: string, date?: { gte?: Date, lte?: Date } } = { userId };
        if (Object.keys(dateFilter).length > 0) {
            whereClause.date = dateFilter;
        }

        const records = await prisma.attendanceRecord.findMany({
            where: whereClause,
            orderBy: { date: 'desc' },
            include: { subject: true }
        });

        const grouped: Record<string, { date: Date, subjectId: string, status: string }[]> = {};
        records.forEach((r: { date: Date, subjectId: string, status: string }) => {
            const dStr = new Date(r.date.getTime() - (r.date.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
            if (!grouped[dStr]) grouped[dStr] = [];
            grouped[dStr].push(r);
        });

        // Fetch all Timetable Periods for the user to map subjects to specific hour slots
        const allTimetables = await prisma.timetablePeriod.findMany({
            where: { userId },
            include: { subject: true },
            orderBy: { startTime: 'asc' } // Ensure chronological order of the day's classes
        });

        // Group Timetable by Day
        const timetableByDay: Record<string, { subjectId: string; subject: { courseCode: string; courseName: string }; dayOfWeek: string; startTime: string }[]> = {};
        allTimetables.forEach((t: { dayOfWeek: string; subjectId: string; subject: { courseCode: string; courseName: string }; startTime: string }) => {
            if (!timetableByDay[t.dayOfWeek]) timetableByDay[t.dayOfWeek] = [];
            timetableByDay[t.dayOfWeek].push(t);
        });

        // Determine the array of dates to render
        const targetDates: string[] = [];

        let itStart = new Date();
        let itEnd = new Date();

        if (startDate && endDate) {
            itStart = new Date(startDate);
            itEnd = new Date(endDate);
        } else if (startDate) {
            itStart = new Date(startDate);
            // end is today
        } else if (endDate) {
            itEnd = new Date(endDate);
            itStart = new Date(itEnd);
            itStart.setDate(itStart.getDate() - 5);
        } else {
            // default last 5 days
            itStart.setDate(itStart.getDate() - 5);
        }

        // Normalize times to midnight to ensure clean loop
        itStart.setHours(0, 0, 0, 0);
        itEnd.setHours(23, 59, 59, 999);

        // Build array of YYYY-MM-DD strings
        for (let d = new Date(itStart); d <= itEnd; d.setDate(d.getDate() + 1)) {
            // Local ISO string hack to avoid timezone shifting issues
            const offset = d.getTimezoneOffset()
            const localD = new Date(d.getTime() - (offset * 60 * 1000))
            targetDates.push(localD.toISOString().split('T')[0]);
        }

        // Format into 8 period chunks exact to the Timetable schedule
        // JS getDay() returns 0 for Sunday, 1 for Monday...
        const daysOfWeekMap = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

        const dailyRecords = targetDates.map(dateStr => {
            const dateObj = new Date(dateStr);
            const dayOfWeekStr = daysOfWeekMap[dateObj.getDay()];
            const todaysRecords = grouped[dateStr] || [];

            // Get today's schedule slots
            const schedule = timetableByDay[dayOfWeekStr] || [];

            const periods = Array(8).fill(null);

            // We map the actual attendance records directly onto the slots predefined by the schedule
            schedule.forEach((periodSlot, index) => {
                if (index < 8) {
                    const matchingRecord = todaysRecords.find((r: { subjectId: string }) => r.subjectId === periodSlot.subjectId);

                    if (matchingRecord) {
                        periods[index] = matchingRecord;
                    } else {
                        // Class is scheduled but no attendance record exists for it on this date yet
                        periods[index] = {
                            status: "UNMARKED",
                            subjectId: periodSlot.subjectId,
                            subject: periodSlot.subject
                        };
                    }
                }
            });

            return {
                date: dateStr,
                periods
            };
        });

        // Filter out dates that have NO timetable periods (e.g. Sunday) unless they explicitly have an extra record
        // This keeps the table clean from empty weekend rows if no explicit date range is given.
        let cleanRecords = dailyRecords;

        if (!startDate || !endDate) {
            cleanRecords = dailyRecords.filter(d =>
                d.periods.some(p => p !== null) || (grouped[d.date] && grouped[d.date].length > 0)
            );
        }

        // Sort the final array
        if (startDate && endDate) {
            // Ascending: from start date to end date
            cleanRecords.sort((a, b) => a.date.localeCompare(b.date));
        } else {
            // Descending: newest first for default view
            cleanRecords.sort((a, b) => b.date.localeCompare(a.date));
        }

        return { success: true, dailyRecords: cleanRecords };
    } catch (error) {
        console.error("Failed to load daily attendance:", error);
        return { success: false, error: "Failed to load daily attendance" };
    }
}
