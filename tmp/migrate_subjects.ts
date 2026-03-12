import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const subjects = await prisma.subject.findMany();

    for (const s of subjects) {
        if (!s.isCombined) {
            await prisma.subject.update({
                where: { id: s.id },
                data: {
                    isCombined: true,
                    subjectGroupId: s.courseName.trim().toUpperCase()
                }
            });
        }
    }
    console.log("Migration complete!");
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
