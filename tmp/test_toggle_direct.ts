import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function testToggle() {
    const user = await prisma.user.findFirst();
    if (!user) {
        console.log("No user found");
        return;
    }

    console.log("Found user:", user.id);

    const dateStr = "2026-03-05";
    const [y, m, d] = dateStr.split('-');
    const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
    dateObj.setHours(0, 0, 0, 0);

    const existing = await prisma.holiday.findFirst({
        where: {
            userId: user.id,
            date: dateObj
        }
    });

    console.log("Existing holiday:", existing);

    if (existing) {
        await prisma.holiday.delete({ where: { id: existing.id } });
        console.log("Deleted holiday");
    } else {
        const h = await prisma.holiday.create({
            data: {
                userId: user.id,
                date: dateObj,
                reason: null
            }
        });
        console.log("Created holiday:", h);
    }

    const dbCheck = await prisma.holiday.findMany();
    console.log("DB Holidays after:", dbCheck);
}

testToggle().catch(console.error).finally(() => prisma.$disconnect());
