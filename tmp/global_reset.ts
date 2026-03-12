import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const deletedRecords = await prisma.attendanceRecord.deleteMany({})
    console.log(`Deleted ${deletedRecords.count} total attendance records.`)

    await prisma.subject.updateMany({
        data: {
            totalHours: 0,
            attendedHours: 0,
            percentage: 0
        }
    })
    console.log(`Reset all subject aggregates.`)

    await prisma.user.updateMany({
        data: {
            overallPercentage: 0,
            totalHours: 0,
            attendedHours: 0
        }
    })
    console.log(`Reset all user aggregates.`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
