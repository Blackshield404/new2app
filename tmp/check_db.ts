import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const subjects = await prisma.subject.findMany({
        select: {
            courseCode: true,
            courseName: true,
            totalHours: true,
            attendedHours: true,
            percentage: true,
            attendanceRecords: {
                select: {
                    status: true,
                    date: true
                }
            }
        }
    })
    console.log(JSON.stringify(subjects, null, 2))
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
