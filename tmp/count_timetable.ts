import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const count = await prisma.timetablePeriod.count()
    console.log(`Total Timetable Periods: ${count}`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
