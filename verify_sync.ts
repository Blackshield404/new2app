
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function testSync() {
    const user = await prisma.user.findFirst();
    if (!user) return;

    console.log("--- Initial State (Assuming all isolated) ---");
    const subjects = await prisma.subject.findMany({ where: { userId: user.id, courseName: 'AI DEEP LEARNING' } });
    subjects.forEach(s => console.log(`${s.courseCode}: isCombined=${s.isCombined}, groupId=${s.subjectGroupId}`));

    console.log("\n--- Mocking 'Turn On' for ONE slot ---");
    const targetName = 'AI DEEP LEARNING';
    const newGroupId = targetName.toUpperCase();

    // This mocks the logic in addTimetablePeriod
    await prisma.subject.updateMany({
        where: { userId: user.id, courseName: targetName },
        data: { isCombined: true, subjectGroupId: newGroupId }
    });

    const updated = await prisma.subject.findMany({ where: { userId: user.id, courseName: targetName } });
    console.log("After Sync:");
    updated.forEach(s => console.log(`${s.courseCode}: isCombined=${s.isCombined}, groupId=${s.subjectGroupId}`));

    const allCombined = updated.every(s => s.isCombined && s.subjectGroupId === newGroupId);
    console.log(`\nSuccess: ${allCombined ? "YES" : "NO"}`);
}

testSync().catch(console.error).finally(() => prisma.$disconnect());
