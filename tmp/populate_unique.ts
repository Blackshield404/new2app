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

// Shuffle helper
function shuffle(array: any[]) {
    let currentIndex = array.length, randomIndex;
    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
    return array;
}

async function main() {
    const users = await prisma.user.findMany()
    console.log(`Found ${users.length} users. Refining timetable distribution...`)

    for (const user of users) {
        const userId = user.id
        console.log(`Processing: ${user.fullName} (${userId})`)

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

        // 3. Populate with unique subjects per day
        for (const day of DAYS) {
            // Shuffle user subjects for this specific day
            const dailySubjects = shuffle([...userSubjects]);

            for (let i = 0; i < SLOTS.length; i++) {
                const slot = SLOTS[i];
                // Pick a subject from the shuffled list (cycling if slots > subjects)
                const sub = dailySubjects[i % dailySubjects.length];

                await prisma.timetablePeriod.create({
                    data: {
                        userId,
                        subjectId: sub.id,
                        dayOfWeek: day,
                        startTime: slot.startTime,
                        endTime: slot.endTime,
                        room: `Room ${Math.floor(Math.random() * 500) + 101}`
                    }
                })
            }
        }
    }

    console.log("Successfully refined timetable. No duplicate subjects on the same day.");
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
