import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const periods = await prisma.timetablePeriod.findMany({
        include: { subject: true }
    });

    const aiPeriods = periods.filter(p => p.subject.courseName === 'AI DEEP LEARNING');
    console.log("AI DEEP LEARNING periods:");
    aiPeriods.forEach(p => console.log(`- ${p.dayOfWeek} ${p.startTime}-${p.endTime} | Code: ${p.subject.courseCode}`));

    const bcPeriods = periods.filter(p => p.subject.courseName === 'BLOCKCHAIN FOR IOT');
    console.log("BLOCKCHAIN FOR IOT periods:");
    bcPeriods.forEach(p => console.log(`- ${p.dayOfWeek} ${p.startTime}-${p.endTime} | Code: ${p.subject.courseCode}`));

}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
