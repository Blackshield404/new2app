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

const NEW_SUBJECTS = [
    { courseCode: "CS101", courseName: "App Development" },
    { courseCode: "CS102", courseName: "Web Development" },
    { courseCode: "CS103", courseName: "DSA" },
    { courseCode: "CS104", courseName: "Cybersecurity" },
    { courseCode: "CS105", courseName: "CompTIA" },
];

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
    console.log(`Found ${users.length} users. Performing clean population...`)

    // Global clean break
    await prisma.attendanceRecord.deleteMany({})
    await prisma.timetablePeriod.deleteMany({})
    await prisma.subject.deleteMany({})

    for (const user of users) {
        const userId = user.id
        console.log(`Populating for: ${user.fullName}`)

        const createdSubjects = [];
        for (const s of NEW_SUBJECTS) {
            const sub = await prisma.subject.create({
                data: { ...s, userId }
            })
            createdSubjects.push(sub);
        }

        for (const day of DAYS) {
            const shuffled = shuffle([...createdSubjects]);
            for (let i = 0; i < SLOTS.length; i++) {
                await prisma.timetablePeriod.create({
                    data: {
                        userId,
                        subjectId: shuffled[i].id,
                        dayOfWeek: day,
                        startTime: SLOTS[i].startTime,
                        endTime: SLOTS[i].endTime,
                        room: `Room ${Math.floor(Math.random() * 500) + 101}`
                    }
                })
            }
        }
    }

    console.log("Global clean reset and unique population complete.");
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
