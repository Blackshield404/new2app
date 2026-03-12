import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const REMOVE_CODES = ['CSE0155', 'OS303']  // Cybersec and Operating Systems

async function main() {
    const users = await prisma.user.findMany()
    let totalRemoved = 0

    for (const user of users) {
        const subjects = await prisma.subject.findMany({
            where: { userId: user.id, courseCode: { in: REMOVE_CODES } }
        })

        for (const s of subjects) {
            console.log(`[${user.fullName}] Removing "${s.courseName}" (${s.courseCode})`)
            // Delete attendance records
            await prisma.attendanceRecord.deleteMany({ where: { subjectId: s.id } })
            // Delete timetable periods
            await prisma.timetablePeriod.deleteMany({ where: { subjectId: s.id } })
            // Delete subject
            await prisma.subject.delete({ where: { id: s.id } })
            totalRemoved++
        }
    }

    console.log(`\nDone. Removed ${totalRemoved} subject(s).`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
