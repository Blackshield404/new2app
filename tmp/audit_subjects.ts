import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany()
    for (const user of users) {
        console.log(`--- User: ${user.fullName} (${user.id}) ---`)
        const subjects = await prisma.subject.findMany({
            where: { userId: user.id },
            orderBy: { courseName: 'asc' }
        })
        console.log(`Total Subjects: ${subjects.length}`)
        subjects.forEach(s => {
            console.log(`  [${s.courseCode}] ${s.courseName} (ID: ${s.id})`)
        })
    }
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
