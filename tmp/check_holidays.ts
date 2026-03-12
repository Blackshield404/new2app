import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function checkHolidays() {
    const holidays = await prisma.holiday.findMany();
    console.log("Holidays in DB:", holidays);
}

checkHolidays().catch(console.error).finally(() => prisma.$disconnect());
