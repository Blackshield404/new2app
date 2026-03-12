import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const SLOTS = [
    { startTime: "09:00", endTime: "10:00" },
    { startTime: "10:00", endTime: "11:00" },
    { startTime: "11:30", endTime: "12:30" },
    { startTime: "14:00", endTime: "15:00" },
    { startTime: "15:00", endTime: "16:00" },
];

const PROPOSED_SUBJECTS = [
    { courseCode: "APP101", courseName: "app" },
    { courseCode: "WEB101", courseName: "web dev" },
    { courseCode: "DSA101", courseName: "dsa" },
    { courseCode: "CYB101", courseName: "cybersecurity" },
    { courseCode: "NET101", courseName: "comptia" },
];

async function main() {
    const users = await prisma.user.findMany()
    console.log(`Found ${users.length} users. Populating all...`)

    for (const user of users) {
        const userId = user.id
        console.log(`Populating for: ${user.fullName} (${userId})`)

        // 1. Ensure subjects exist for this user
        for (const s of PROPOSED_SUBJECTS) {
            await prisma.subject.upsert({
                where: {
                    userId_courseCode: { userId, courseCode: s.courseCode }
                },
                update: { courseName: s.courseName },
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
    }

    console.log("Successfully populated timetable for ALL users.")
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
