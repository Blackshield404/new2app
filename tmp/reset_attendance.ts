import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const userId = 'HrU4pXinaIUzNjUos1ula5SyxaY'

    // 1. Delete all attendance records
    const deletedRecords = await prisma.attendanceRecord.deleteMany({
        where: { userId }
    })
    console.log(`Deleted ${deletedRecords.count} attendance records.`)

    // 2. Reset subject aggregates
    const resetSubjects = await prisma.subject.updateMany({
        where: { userId },
        data: {
            totalHours: 0,
            attendedHours: 0,
            percentage: 0
        }
    })
    console.log(`Reset ${resetSubjects.count} subjects.`)

    // 3. Reset user overall stats
    const resetUser = await prisma.user.update({
        where: { id: userId },
        data: {
            overallPercentage: 0,
            totalHours: 0,
            attendedHours: 0
        }
    })
    console.log(`Reset user overall stats.`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
