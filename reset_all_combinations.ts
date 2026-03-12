
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function resetAll() {
    console.log("Resetting all subject combination flags...");
    const result = await prisma.subject.updateMany({
        data: {
            isCombined: false,
            subjectGroupId: null
        }
    });
    console.log(`Updated ${result.count} subjects.`);
}

resetAll().catch(console.error).finally(() => prisma.$disconnect());
