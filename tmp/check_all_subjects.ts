import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
    const allSubjects = await prisma.subject.findMany()
    console.log(`Total subjects across all users: ${allSubjects.length}`)
    const uniqueNames = Array.from(new Set(allSubjects.map(s => s.courseName)))
    console.log("Common subject names:", uniqueNames)
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
