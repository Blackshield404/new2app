
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function verify() {
    const combined = await prisma.subject.findMany({
        where: { isCombined: true }
    });
    console.log(`Combined subjects found: ${combined.length}`);

    const withGroup = await prisma.subject.findMany({
        where: { NOT: { subjectGroupId: null } }
    });
    console.log(`Subjects with GroupId found: ${withGroup.length}`);
}

verify().catch(console.error).finally(() => prisma.$disconnect());
