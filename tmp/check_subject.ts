import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const subjects = await prisma.subject.findMany({
        include: {
            attendanceRecords: true,
            timetablePeriods: true
        }
    });

    console.log(`Total subjects: ${subjects.length}`);
    subjects.forEach(s => {
        console.log(`ID: ${s.id} | Code: ${s.courseCode} | Name: ${s.courseName} | isCombined: ${s.isCombined} | Group: ${s.subjectGroupId} | Periods: ${s.timetablePeriods.length} | Records: ${s.attendanceRecords.length}`);
    });
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
