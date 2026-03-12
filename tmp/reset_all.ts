import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const users = await prisma.user.findMany()
    if (users.length === 0) {
        console.log("No users found.")
        return
    }

    const user = users[0]
    const userId = user.id
    console.log(`Resetting attendance for User: ${user.fullName} (${userId})`)

    const deletedRecords = await prisma.attendanceRecord.deleteMany({
        where: { userId }
    })
    console.log(`Deleted ${deletedRecords.count} attendance records.`)

    await prisma.subject.updateMany({
        where: { userId },
        data: {
            totalHours: 0,
            attendedHours: 0,
            percentage: 0
        }
    })
    console.log(`Reset subjects.`)

    await prisma.user.update({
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
