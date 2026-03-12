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
    console.log(`User: ${user.fullName} (${userId})`)

    const subjects = await prisma.subject.findMany({
        where: { userId }
    })
    console.log("Subjects available:")
    console.log(JSON.stringify(subjects, null, 2))

    const existingPeriods = await prisma.timetablePeriod.findMany({
        where: { userId }
    })
    console.log(`Existing Timetable Periods: ${existingPeriods.length}`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
