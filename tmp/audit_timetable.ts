import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany()

    for (const user of users) {
        console.log(`\n=== ${user.fullName} ===`)
        const subjects = await prisma.subject.findMany({
            where: { userId: user.id },
            include: { timetablePeriods: true }
        })

        for (const s of subjects) {
            const days = s.timetablePeriods.map(p => p.dayOfWeek).join(', ')
            console.log(`  ${s.courseName} (${s.courseCode}): ${s.timetablePeriods.length} slots [${days || 'NONE'}]`)
        }
    }
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
