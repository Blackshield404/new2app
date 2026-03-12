import { toggleHoliday } from "./src/lib/actions/holiday";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testToggle() {
    const user = await prisma.user.findFirst();
    if (!user) {
        console.log("No user found");
        return;
    }

    console.log("Found user:", user.id);

    // Test toggle
    console.log("Calling toggleHoliday...");
    const res = await toggleHoliday({ userId: user.id, dateStr: "2026-03-05" });
    console.log("Result:", res);

    const dbCheck = await prisma.holiday.findMany();
    console.log("DB Holidays after:", dbCheck);
}

testToggle().catch(console.error).finally(() => prisma.$disconnect());
