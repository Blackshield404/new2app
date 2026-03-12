import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const count = await prisma.attendanceRecord.count()
    console.log(`Total Attendance Records: ${count}`)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
