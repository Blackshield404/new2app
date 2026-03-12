import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Deleting all AttendanceRecords...')
    await prisma.attendanceRecord.deleteMany({})

    console.log('Deleting all TimetablePeriods...')
    await prisma.timetablePeriod.deleteMany({})

    console.log('Deleting all Subjects...')
    await prisma.subject.deleteMany({})

    console.log('Successfully cleared all attendance, timetable, and subject records.')
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
