import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany()
    for (const u of users) {
        console.log(`--- User: ${u.fullName} (${u.id}) ---`)
        const periods = await prisma.timetablePeriod.findMany({
            where: { userId: u.id },
            include: { subject: true },
            orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }]
        })
        console.log(`Total Periods: ${periods.length}`)
        periods.forEach(p => {
            console.log(`  ${p.dayOfWeek} ${p.startTime}-${p.endTime}: ${p.subject.courseName} (${p.room})`)
        })
    }
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
