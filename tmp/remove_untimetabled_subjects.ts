import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany()
    let totalRemoved = 0;

    for (const user of users) {
        // Find all subjects for this user that have NO timetable periods
        const subjects = await prisma.subject.findMany({
            where: { userId: user.id },
            include: { timetablePeriods: true }
        })

        const untimetabled = subjects.filter(s => s.timetablePeriods.length === 0)

        for (const s of untimetabled) {
            console.log(`[${user.fullName}] Removing "${s.courseName}" (${s.courseCode}) — no timetable entries`)
            // Delete attendance records first (if any)
            await prisma.attendanceRecord.deleteMany({ where: { subjectId: s.id } })
            await prisma.subject.delete({ where: { id: s.id } })
            totalRemoved++
        }
    }

    console.log(`\nDone. Removed ${totalRemoved} subject(s) with no timetable entries.`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
