
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function combine() {
    console.log("Combining CSE3427 and CSE3427_P...");

    // Find subjects that match the codes or names
    const subjects = await prisma.subject.findMany({
        where: {
            OR: [
                { courseCode: "CSE3427" },
                { courseCode: "CSE3427_P" },
                { courseName: { contains: "3427" } }
            ]
        }
    });

    if (subjects.length === 0) {
        console.log("No matching subjects found.");
        return;
    }

    console.log(`Found ${subjects.length} subjects to combine.`);

    const result = await prisma.subject.updateMany({
        where: {
            id: { in: subjects.map(s => s.id) }
        },
        data: {
            isCombined: true,
            subjectGroupId: "CSE3427"
        }
    });

    console.log(`Successfully combined ${result.count} subjects under Group ID: CSE3427`);
}

combine().catch(console.error).finally(() => prisma.$disconnect());
