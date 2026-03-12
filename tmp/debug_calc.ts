import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

function getStatusMessage(percentage: number, total: number, attended: number, absent: number, target: number, remaining: number) {
    if (total === 0) return "No classes recorded yet";
    const totalPossible = total + remaining;
    if (totalPossible === 0) return "No classes scheduled";

    if (totalPossible - absent < (target / 100) * totalPossible) {
        return `IMPOSSIBLE: CANNOT REACH ${target}% (absent: ${absent}, totalPossible: ${totalPossible}, targetReq: ${(target / 100) * totalPossible})`;
    }

    if (percentage < target) {
        const needed = Math.ceil((target * total - 100 * attended) / (100 - target));
        return `AT RISK: ATTEND NEXT ${needed} (percentage: ${percentage}%, total: ${total})`;
    } else {
        return "SAFE";
    }
}

async function main() {
    const users = await prisma.user.findMany()
    const user = users[0]
    const userId = user.id

    const subjects = await prisma.subject.findMany({
        where: { userId },
        include: { attendanceRecords: true }
    })

    const periods = await prisma.timetablePeriod.findMany({
        where: { userId },
        include: { subject: true }
    })

    console.log(`Debug for User: ${user.fullName}`)
    const semesterStart = new Date(2026, 0, 7)
    const endDateObj = new Date(2026, 4, 6)
    const today = new Date("2026-03-01") // Mock today as tomorrow to be safe
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const dayMap: Record<string, number> = {
        "SUNDAY": 0, "MONDAY": 1, "TUESDAY": 2, "WEDNESDAY": 3, "THURSDAY": 4, "FRIDAY": 5, "SATURDAY": 6
    }

    subjects.forEach(s => {
        const subjectPeriods = periods.filter(p => p.subject.courseCode === s.courseCode)
        if (subjectPeriods.length === 0) return

        const records = s.attendanceRecords
        const hasRecord = new Set(records.map(r => r.date.toISOString().split('T')[0]))
        const suspendedDates = new Set(records.filter(r => r.status === "SUSPENDED").map(r => r.date.toISOString().split('T')[0]))

        // Past Total
        let pastTotal = 0
        for (let d = new Date(semesterStart); d <= yesterday; d.setDate(d.getDate() + 1)) {
            const dStr = d.toISOString().split('T')[0]
            const occurrences = subjectPeriods.filter(p => dayMap[p.dayOfWeek] === d.getDay()).length
            if (!suspendedDates.has(dStr)) pastTotal += occurrences
        }
        // Today check
        const todayStr = today.toISOString().split('T')[0]
        if (hasRecord.has(todayStr) && !suspendedDates.has(todayStr)) {
            const occurrences = subjectPeriods.filter(p => dayMap[p.dayOfWeek] === today.getDay()).length
            pastTotal += occurrences
        }

        // Attended
        let attended = 0
        records.forEach(r => {
            if (r.status === "PRESENT") {
                const occurrences = subjectPeriods.filter(p => dayMap[p.dayOfWeek] === r.date.getDay()).length
                attended += occurrences
            }
        })

        // Absent
        let absent = 0
        records.forEach(r => {
            if (r.status === "ABSENT") {
                const occurrences = subjectPeriods.filter(p => dayMap[p.dayOfWeek] === r.date.getDay()).length
                absent += occurrences
            }
        })

        // Remaining
        let remaining = 0
        for (let d = new Date(today); d <= endDateObj; d.setDate(d.getDate() + 1)) {
            const dStr = d.toISOString().split('T')[0]
            if (!hasRecord.has(dStr)) {
                const occurrences = subjectPeriods.filter(p => dayMap[p.dayOfWeek] === d.getDay()).length
                remaining += occurrences
            }
        }

        const currentPercentage = pastTotal > 0 ? (attended / pastTotal) * 100 : 0
        const msg = getStatusMessage(currentPercentage, pastTotal, attended, absent, 75, remaining)

        console.log(`Subject: ${s.courseName} (${s.courseCode})`)
        console.log(`  PastTotal: ${pastTotal}, Attended: ${attended}, Absent: ${absent}, Remaining: ${remaining}`)
        console.log(`  Msg: ${msg}`)
    })
}

main()
    .catch(e => console.error(e))
    .finally(() => prisma.$disconnect())
