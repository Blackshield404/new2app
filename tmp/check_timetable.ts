import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();

async function main() {
    const periods = await p.timetablePeriod.findMany({
        include: { subject: true },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        take: 50
    });

    const dayCount: Record<string, number> = {};
    periods.forEach(pp => {
        const key = `${pp.subject.courseName} (${pp.subject.courseCode}) - ${pp.dayOfWeek}`;
        dayCount[key] = (dayCount[key] || 0) + 1;
    });

    console.log('Total timetable periods:', periods.length);
    console.log('\nPer course per day:');
    Object.entries(dayCount).sort().forEach(([k, v]) => console.log(`  ${k}: ${v} period(s)`));

    // Count per-subject total periods per week
    const subjectWeekly: Record<string, number> = {};
    periods.forEach(pp => {
        const name = `${pp.subject.courseName} (${pp.subject.courseCode})`;
        subjectWeekly[name] = (subjectWeekly[name] || 0) + 1;
    });
    console.log('\nWeekly periods per subject:');
    Object.entries(subjectWeekly).sort().forEach(([k, v]) => console.log(`  ${k}: ${v}/week`));

    // Calculate expected TH from Jan 7 to today (per subject)
    const start = new Date(2026, 0, 7);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const dayMap: Record<string, number> = {
        "SUNDAY": 0, "MONDAY": 1, "TUESDAY": 2,
        "WEDNESDAY": 3, "THURSDAY": 4, "FRIDAY": 5, "SATURDAY": 6
    };

    // Group periods by subject
    const subjectPeriods: Record<string, typeof periods> = {};
    periods.forEach(pp => {
        const name = `${pp.subject.courseName} (${pp.subject.courseCode})`;
        if (!subjectPeriods[name]) subjectPeriods[name] = [];
        subjectPeriods[name].push(pp);
    });

    console.log('\nProjected TH (Jan 7 to yesterday) per subject:');
    for (const [name, sps] of Object.entries(subjectPeriods)) {
        const ppd = new Map<number, number>();
        sps.forEach(sp => {
            const dn = dayMap[sp.dayOfWeek];
            ppd.set(dn, (ppd.get(dn) || 0) + 1);
        });
        let th = 0;
        for (let d = new Date(start); d <= yesterday; d.setDate(d.getDate() + 1)) {
            th += ppd.get(d.getDay()) || 0;
        }
        console.log(`  ${name}: TH=${th}`);
    }

    // Count attendance records
    const records = await p.attendanceRecord.findMany();
    const present = records.filter(r => r.status === 'PRESENT').length;
    const absent = records.filter(r => r.status === 'ABSENT').length;
    console.log(`\nAttendance records: PRESENT=${present}, ABSENT=${absent}, total=${records.length}`);

    await p.$disconnect();
}
main();
