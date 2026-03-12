
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
    const result = await prisma.subject.updateMany({
        data: {
            isCombined: false,
            subjectGroupId: null
        }
    });
    console.log(`Reset ${result.count} subjects.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
