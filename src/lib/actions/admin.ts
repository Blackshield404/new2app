"use server";

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function getAdminMetrics() {
    try {
        const students = await prisma.user.findMany({
            where: { role: "STUDENT" },
            select: {
                id: true,
                fullName: true,
                rollNumber: true,
                overallPercentage: true,
                totalHours: true,
                attendedHours: true,
                instituteName: true
            },
            orderBy: {
                overallPercentage: 'asc' // lowest first so admin sees at-risk students 
            }
        });

        const settings = await prisma.systemSettings.findFirst() || await prisma.systemSettings.create({
            data: { minimumAttendanceThreshold: 75.0 }
        });

        const totalStudents = students.length;
        let studentsAtRisk = 0;
        let studentsDanger = 0;

        // Default thresholds per spec
        const warningThresh = settings.minimumAttendanceThreshold;
        const dangerThresh = warningThresh - 5.0; // Assume 5% interval for danger

        students.forEach((s) => {
            if (s.overallPercentage < dangerThresh) studentsDanger++;
            else if (s.overallPercentage < warningThresh) studentsAtRisk++;
        });

        return {
            success: true,
            data: {
                students,
                metrics: {
                    totalStudents,
                    studentsAtRisk,
                    studentsDanger,
                    threshold: warningThresh
                }
            }
        };
    } catch {
        return { success: false, error: "Failed to load admin data" };
    }
}

export async function updateThreshold(newThreshold: number) {
    try {
        const settings = await prisma.systemSettings.upsert({
            where: { id: "default" },
            update: { minimumAttendanceThreshold: newThreshold },
            create: { minimumAttendanceThreshold: newThreshold }
        });
        return { success: true, threshold: settings.minimumAttendanceThreshold };
    } catch {
        return { success: false, error: "Failed to update threshold" };
    }
}
