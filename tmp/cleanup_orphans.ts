import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const subjects = await prisma.subject.findMany({
        include: {
            _count: {
                select: { timetablePeriods: true, attendanceRecords: true }
            }
        }
    });

    let deletedCount = 0;
    for (const s of subjects) {
        if (s._count.timetablePeriods === 0 && s._count.attendanceRecords === 0) {
            await prisma.subject.delete({
                where: { id: s.id }
            });
            deletedCount++;
            console.log(`Deleted orphaned subject: ${s.courseCode} - ${s.courseName}`);
        }
    }
    console.log(`Garbage collection complete! Deleted ${deletedCount} orphaned subjects.`);
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
