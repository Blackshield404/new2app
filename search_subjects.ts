
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function search() {
    const subjects = await prisma.subject.findMany();
    subjects.forEach(s => {
        console.log(`Code: ${s.courseCode} | Name: ${s.courseName} | GroupID: ${s.subjectGroupId}`);
    });
}

search().catch(console.error).finally(() => prisma.$disconnect());
