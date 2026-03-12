import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const SLOTS = [
    { startTime: "09:00", endTime: "10:00" },
    { startTime: "10:00", endTime: "11:00" },
    { startTime: "11:30", endTime: "12:30" },
    { startTime: "14:00", endTime: "15:00" },
];

const PROPOSED_SUBJECTS = [
    { courseCode: "CSE301", courseName: "Web Development" },
    { courseCode: "CSE302", courseName: "App Development" },
    { courseCode: "CSE303", courseName: "Cyber Security" },
    { courseCode: "CSE304", courseName: "Database Systems" },
    { courseCode: "MAT201", courseName: "Applied Mathematics" },
];

async function main() {
    const users = await prisma.user.findMany()
    if (users.length === 0) return
    const userId = users[0].id

    // 1. Ensure subjects exist
    for (const s of PROPOSED_SUBJECTS) {
        await prisma.subject.upsert({
            where: {
                userId_courseCode: { userId, courseCode: s.courseCode }
            },
            update: {},
            create: { ...s, userId }
        })
    }

    const userSubjects = await prisma.subject.findMany({ where: { userId } })

    // 2. Clear existing timetable
    await prisma.timetablePeriod.deleteMany({ where: { userId } })

    // 3. Populate
    for (const day of DAYS) {
        for (const slot of SLOTS) {
            const randomSub = userSubjects[Math.floor(Math.random() * userSubjects.length)]
            await prisma.timetablePeriod.create({
                data: {
                    userId,
                    subjectId: randomSub.id,
                    dayOfWeek: day,
                    startTime: slot.startTime,
                    endTime: slot.endTime,
                    room: `Room ${Math.floor(Math.random() * 500) + 101}`
                }
            })
        }
    }

    console.log(`Successfully populated timetable for ${users[0].fullName}`)
}

// Note: I need to check if the unique constraint 'userId_courseCode' exists in schema.
// If it doesn't, I must be careful. Let's check schema first.

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
