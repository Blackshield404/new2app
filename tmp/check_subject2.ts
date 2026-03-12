import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

async function main() {
    const subjects = await prisma.subject.findMany({
        include: {
            attendanceRecords: true,
            timetablePeriods: true
        }
    });

    let out = `Total subjects: ${subjects.length}\n`;
    subjects.forEach(s => {
        out += `ID: ${s.id} | Code: ${s.courseCode} | Name: ${s.courseName} | isCombined: ${s.isCombined} | Group: ${s.subjectGroupId} | Periods: ${s.timetablePeriods.length} | Records: ${s.attendanceRecords.length}\n`;
    });

    fs.writeFileSync('tmp/subjects_utf8.txt', out, 'utf8');
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
