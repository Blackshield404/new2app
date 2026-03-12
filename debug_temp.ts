
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findFirst();
    if (!user) {
        console.log("No user found.");
        return;
    }
    const subjects = await prisma.subject.findMany({
        where: { userId: user.id },
        orderBy: { courseName: 'asc' }
    });
    console.log(`Subjects for ${user.fullName}:`);
    subjects.forEach(s => {
        console.log(`- ${s.courseName} (${s.courseCode}): isCombined=${s.isCombined}, groupId=${s.subjectGroupId}`);
    });
}

main().catch(console.error).finally(() => prisma.$disconnect());
