"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { CalendarOff, Printer, FileText, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { getAttendanceBySubject } from "@/lib/actions/attendance";
import { getUserProfile } from "@/lib/actions/profile";
import { getTimetable } from "@/lib/actions/timetable";
import { getHolidays } from "@/lib/actions/holiday";
import { Button } from "@/components/ui/button";
// Switch and Label removed — unused
import * as XLSX from "xlsx";

// ============================================================
// ATTENDANCE ENGINE — College ERP Model
// Semester: Jan 7, 2026 – May 6, 2026
// Sunday = holiday | Mon–Sat = working days
//
// TH = Total Held classes (scheduled classes conducted till today)
// AH = Attended Hours (classes student was PRESENT for)
//
// Formulas:
//   Attendance %  = (AH / TH) × 100        (0% if TH = 0)
//   Safe Bunks    = floor(AH / 0.75 - TH)   (max Y: AH/(TH+Y) ≥ 0.75)
//   Classes Needed = ceil((0.75*TH - AH) / 0.25)  (min X: (AH+X)/(TH+X) ≥ 0.75)
// ============================================================

/**
 * @param T_past  Total Held — scheduled classes conducted till today
 * @param T_full  Total classes scheduled for the whole semester
 * @param AH      Attended Hours — PRESENT count
 * @param target  Target attendance % (default 75)
 */
function getStatusMessage(T_past: number, T_full: number, AH: number, target: number) {
    if (T_full === 0) {
        return { text: "No classes scheduled", color: "text-muted-foreground" };
    }
    if (T_past === 0) {
        return { text: "No classes held yet", color: "text-muted-foreground" };
    }

    const targetFrac = target / 100;
    const requiredTotal = Math.ceil(targetFrac * T_full);
    const maxBunks = T_full - requiredTotal;
    const bunksTaken = T_past - AH;
    const bunksLeft = maxBunks - bunksTaken;

    if (bunksLeft > 0) {
        return {
            text: `Safe · Can bunk ${bunksLeft} classes overall`,
            color: "text-green-600 font-medium"
        };
    } else if (bunksLeft === 0) {
        return {
            text: `ON TRACK · No bunks left`,
            color: "text-orange-500 font-semibold"
        };
    } else {
        const classesNeeded = requiredTotal - AH;
        const classesRemaining = T_full - T_past;
        if (classesNeeded > classesRemaining) {
            return {
                text: `Below ${target}% · Need ${classesNeeded} classes to hit target`,
                color: "text-red-600 font-bold"
            };
        } else {
            return {
                text: `Below ${target}% · Must attend ${classesNeeded} remaining classes`,
                color: "text-orange-600 font-semibold"
            };
        }
    }
}

interface SubjectData {
    id: string;
    courseName: string;
    courseCode: string;
    percentage: number;
    totalHours: number;
    attendedHours: number;
    attendanceRecords?: { date: string | Date; status: string }[];
    isCombined?: boolean;
    subjectGroupId?: string;
}

export default function AttendancePage() {
    const [subjects, setSubjects] = useState<SubjectData[]>([]);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState("");
    const [, setUserSemester] = useState("1");

    // UI states
    const [showDetails, setShowDetails] = useState(false);
    const [targetAttendance, setTargetAttendance] = useState(75);

    // Filter states
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [timetable, setTimetable] = useState<{ subject: { courseCode: string }; dayOfWeek: string }[]>([]);
    const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
    const [attendanceStartDate, setAttendanceStartDate] = useState<string | null>(null);
    const [attendanceEndDate, setAttendanceEndDate] = useState<string | null>(null);

    // ─────────────────────────────────────────────────────────────────
    // CALCULATOR FUNCTIONS
    // ─────────────────────────────────────────────────────────────────

    const getEffectiveStartDate = useCallback(() => {
        const defaultStart = new Date(2026, 0, 7); // Jan 7, 2026
        if (!attendanceStartDate) return defaultStart;

        const customStart = new Date(attendanceStartDate);
        return customStart > defaultStart ? customStart : defaultStart;
    }, [attendanceStartDate]);

    const getEffectiveEndDate = useCallback(() => {
        const defaultEnd = new Date(2026, 4, 6); // May 6, 2026
        if (!attendanceEndDate) return defaultEnd;

        const customEnd = new Date(attendanceEndDate);
        return customEnd < defaultEnd ? customEnd : defaultEnd;
    }, [attendanceEndDate]);

    /**
     * calculateTotalSemesterClasses
     * Counts ALL scheduled class days for a subject across the full semester
     * (Respecting custom attendanceStartDate)
     * This is T_full used for bunk allowance calculation.
     */
    const calculateTotalSemesterClasses = useCallback((courseCodes: string | string[]) => {
        const codesArray = Array.isArray(courseCodes) ? courseCodes : [courseCodes];
        const semesterStart = getEffectiveStartDate();
        const semesterEnd = getEffectiveEndDate();

        const subjectPeriods = timetable.filter(p => codesArray.includes(p.subject.courseCode));
        if (subjectPeriods.length === 0) return 0;

        const dayMap: Record<string, number> = {
            "SUNDAY": 0, "MONDAY": 1, "TUESDAY": 2,
            "WEDNESDAY": 3, "THURSDAY": 4, "FRIDAY": 5, "SATURDAY": 6
        };
        // Count how many periods exist on each day of week
        const periodsPerDay = new Map<number, number>();
        subjectPeriods.forEach(p => {
            const dayNum = dayMap[p.dayOfWeek];
            periodsPerDay.set(dayNum, (periodsPerDay.get(dayNum) || 0) + 1);
        });

        let count = 0;
        for (let d = new Date(semesterStart); d <= semesterEnd; d.setDate(d.getDate() + 1)) {
            count += periodsPerDay.get(d.getDay()) || 0;
        }
        return count;
    }, [timetable, getEffectiveStartDate, getEffectiveEndDate]);

    /**
     * calculatePastClasses (TH — Total Hours)
     * Counts scheduled class hours from effective start date up to and including today
     * (if today's attendance has already been marked), excluding suspended/holiday days.
     * Uses timetable periods-per-day for accurate hour counting.
     */
    const calculatePastClasses = useCallback((courseCodes: string | string[], records: { status: string; date: string | Date }[] = []) => {
        const codesArray = Array.isArray(courseCodes) ? courseCodes : [courseCodes];
        const semesterStart = getEffectiveStartDate();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (today < semesterStart) return 0;
        const semesterEnd = getEffectiveEndDate();
        const limitDate = today > semesterEnd ? semesterEnd : today;

        const subjectPeriods = timetable.filter(p => codesArray.includes(p.subject.courseCode));
        if (subjectPeriods.length === 0) return 0;

        const dayMap: Record<string, number> = {
            "SUNDAY": 0, "MONDAY": 1, "TUESDAY": 2,
            "WEDNESDAY": 3, "THURSDAY": 4, "FRIDAY": 5, "SATURDAY": 6
        };
        const periodsPerDay = new Map<number, number>();
        subjectPeriods.forEach(p => {
            const dayNum = dayMap[p.dayOfWeek];
            periodsPerDay.set(dayNum, (periodsPerDay.get(dayNum) || 0) + 1);
        });

        const toLocalDateStr = (d: Date) =>
            new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];

        const suspendedDates = new Set(
            records.filter(r => r.status === "SUSPENDED").map(r => toLocalDateStr(new Date(r.date)))
        );
        const markedDates = new Set(
            records.map(r => toLocalDateStr(new Date(r.date)))
        );

        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        let count = 0;
        for (let d = new Date(semesterStart); d <= yesterday && d <= limitDate; d.setDate(d.getDate() + 1)) {
            const periodsOnDay = periodsPerDay.get(d.getDay()) || 0;
            if (periodsOnDay > 0) {
                const dStr = toLocalDateStr(d);
                if (!suspendedDates.has(dStr) && !holidayDates.has(dStr)) count += periodsOnDay;
            }
        }
        const todayStr = toLocalDateStr(today);
        const todayPeriods = periodsPerDay.get(today.getDay()) || 0;
        if (today >= semesterStart && todayPeriods > 0 && markedDates.has(todayStr) && !suspendedDates.has(todayStr) && !holidayDates.has(todayStr)) {
            count += todayPeriods;
        }
        return count;
    }, [timetable, holidayDates, getEffectiveStartDate, getEffectiveEndDate]);

    /**
     * calculateAttendedClasses
     * Simply counts PRESENT records. 1 record = 1 class attended.
     */
    const calculateAttendedClasses = useCallback((_courseCodes: string | string[], records: { status: string }[] = []) => {
        return records.filter(r => r.status === "PRESENT").length;
    }, []);

    /**
     * calculateRemainingClasses
     * Classes from today (or next unrecorded day) to May 6.
     * Used as T_remaining for impossibility check.
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _calculateRemainingClasses = useCallback((courseCodes: string | string[], records: { status: string; date: string | Date }[] = []) => {
        const codesArray = Array.isArray(courseCodes) ? courseCodes : [courseCodes];
        const semesterEnd = getEffectiveEndDate();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (today > semesterEnd) return 0;

        const subjectPeriods = timetable.filter(p => codesArray.includes(p.subject.courseCode));
        if (subjectPeriods.length === 0) return 0;

        const dayMap: Record<string, number> = {
            "SUNDAY": 0, "MONDAY": 1, "TUESDAY": 2,
            "WEDNESDAY": 3, "THURSDAY": 4, "FRIDAY": 5, "SATURDAY": 6
        };
        const subjectDays = new Set(subjectPeriods.map(p => dayMap[p.dayOfWeek]));

        const toLocalDateStr = (d: Date) =>
            new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];

        const markedDates = new Set(records.map(r => toLocalDateStr(new Date(r.date))));

        let count = 0;
        for (let d = new Date(today); d <= semesterEnd; d.setDate(d.getDate() + 1)) {
            if (subjectDays.has(d.getDay())) {
                const dStr = toLocalDateStr(d);
                // Count today only if NOT already marked, future days always count
                if (!markedDates.has(dStr)) count++;
            }
        }
        return count;
    }, [timetable, getEffectiveEndDate]);

    const loadSubjects = useCallback(async (uid: string, start?: string, end?: string) => {
        setLoading(true);
        const [attResult, ttResult, holidayResult] = await Promise.all([
            getAttendanceBySubject(uid, start || undefined, end || undefined),
            getTimetable(uid),
            getHolidays(uid)
        ]);

        if (attResult.success) {
            setSubjects((attResult.subjects || []).map(s => ({ ...s, subjectGroupId: s.subjectGroupId ?? undefined })));
        }
        if (ttResult.success) {
            setTimetable(ttResult.periods || []);
        }
        if (holidayResult.success && holidayResult.holidays) {
            const toLocalDateStr = (d: Date) =>
                new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
            setHolidayDates(new Set(holidayResult.holidays.map(h => toLocalDateStr(new Date(h.date)))));
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const u = JSON.parse(storedUser);
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setUserId(u.id);
            if (u.semester) setUserSemester(u.semester);

            // Fetch live profile to get accurate semester and start/end dates
            getUserProfile(u.id).then((res) => {
                if (res.success && res.user) {
                    if (res.user.semester) setUserSemester(res.user.semester);
                    if (res.user.attendanceStartDate) setAttendanceStartDate(String(res.user.attendanceStartDate));
                    if (res.user.attendanceEndDate) setAttendanceEndDate(String(res.user.attendanceEndDate));
                }
            });

            loadSubjects(u.id);
        }
    }, [loadSubjects]);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    function _handleSearch() {
        if (!userId) return;
        loadSubjects(userId, startDate, endDate);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    function _handleReset() {
        if (!userId) return;
        setStartDate("");
        setEndDate("");
        loadSubjects(userId);
    }

    const visibleSubjects = useMemo(() => {
        const groups: Record<string, {
            id: string,
            courseName: string,
            courseCodes: string[],
            attendanceRecords: { status: string; date: string | Date }[],
            isCombined: boolean,
            subjectGroupId: string | undefined
        }> = {};

        subjects.forEach(s => {
            // Prioritize subjectGroupId for purposeful manual grouping (e.g., "3426" and "3426_P" -> "PHYSICS")
            // Fallback to courseName for automatic grouping (prevents duplicate rows for the same name)
            const groupKey = s.subjectGroupId
                ? `GROUP_${s.subjectGroupId.trim().toUpperCase()}`
                : `NAME_${s.courseName.trim().toUpperCase()}`;

            if (!groups[groupKey]) {
                groups[groupKey] = {
                    id: s.id,
                    courseName: s.courseName,
                    courseCodes: [s.courseCode],
                    attendanceRecords: [...(s.attendanceRecords || [])],
                    isCombined: s.isCombined || false,
                    subjectGroupId: s.subjectGroupId || undefined
                };
            } else {
                if (!groups[groupKey].courseCodes.includes(s.courseCode)) {
                    groups[groupKey].courseCodes.push(s.courseCode);
                }
                if (s.attendanceRecords) {
                    groups[groupKey].attendanceRecords.push(...s.attendanceRecords);
                }
                if (s.isCombined) groups[groupKey].isCombined = true;
            }
        });

        // Convert groups back to array and filter out orphaned ones
        const filteredGroups = Object.values(groups).filter(group => {
            const TH = calculatePastClasses(group.courseCodes, group.attendanceRecords);
            const AH = calculateAttendedClasses(group.courseCodes, group.attendanceRecords);
            const totalScheduled = calculateTotalSemesterClasses(group.courseCodes);
            return totalScheduled > 0 || TH > 0 || AH > 0;
        });

        // Add displayCourseCode property
        return filteredGroups.map(group => {
            // Prioritize subjectGroupId (Integration Code) for display
            const displayCourseCode = group.subjectGroupId || group.courseCodes[0];

            return {
                ...group,
                displayCourseCode
            };
        });
    }, [subjects, calculatePastClasses, calculateAttendedClasses, calculateTotalSemesterClasses]);

    function handleExport() {
        if (visibleSubjects.length === 0) return;

        const headers = ["SL.NO.", "COURSE NAME", "TH", "AH", "%AH"];
        const rows = visibleSubjects.map((s, idx) => {
            const TH = calculatePastClasses(s.courseCodes, s.attendanceRecords);
            const AH = calculateAttendedClasses(s.courseCodes, s.attendanceRecords);
            const pct = TH > 0 ? (AH / TH) * 100 : 0;
            return [
                idx + 1,
                `${s.courseName} (${s.displayCourseCode})`,
                TH,
                AH,
                `${pct.toFixed(2)}%`
            ];
        });

        const totalTh = visibleSubjects.reduce((acc, s) => acc + calculatePastClasses(s.courseCodes, s.attendanceRecords), 0);
        const totalAh = visibleSubjects.reduce((acc, s) => acc + calculateAttendedClasses(s.courseCodes, s.attendanceRecords), 0);
        const totalAhPer = totalTh > 0 ? ((totalAh / totalTh) * 100).toFixed(2) : "0.00";
        rows.push(["", "Total", totalTh, totalAh, `${totalAhPer}%`]);

        const dateString = startDate && endDate
            ? ` (${new Date(startDate).toLocaleDateString("en-GB").replace(/\//g, "-")} to ${new Date(endDate).toLocaleDateString("en-GB").replace(/\//g, "-")})`
            : "";

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        XLSX.utils.book_append_sheet(wb, ws, "Attendance Report");
        XLSX.writeFile(wb, `attendance_report${dateString}.xlsx`);
    }

    function handlePrint() {
        window.print();
    }

    if (loading && visibleSubjects.length === 0) {
        return (
            <div className="animate-pulse flex gap-6 flex-col p-4">
                {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-secondary rounded-2xl w-full"></div>)}
            </div>
        );
    }

    if (visibleSubjects.length === 0 && !startDate && !endDate && !loading) {
        return (
            <Card className="border-dashed border-2 glass-card bg-primary/5 mt-8 mx-4">
                <CardContent className="flex flex-col items-center justify-center py-24 text-center space-y-6">
                    <div className="bg-background p-6 rounded-full shadow-soft-lg">
                        <CalendarOff className="h-12 w-12 text-primary" />
                    </div>
                    <div>
                        <h3 className="text-2xl font-bold text-foreground mb-2">No Subjects Configured</h3>
                        <p className="text-muted-foreground text-balance">
                            Add periods in the Timetable section to start tracking attendance.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="animate-in fade-in duration-500 pb-24 max-w-2xl mx-auto px-1 sm:px-4 pt-4">

            <div className="mb-6">
                <div className="flex justify-between items-center mb-6 px-1 border-b border-border/40 pb-4">
                    <h3 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">Course-wise Analytics</h3>
                    <div className="flex items-center gap-4">
                        <select
                            value={targetAttendance}
                            onChange={(e) => setTargetAttendance(Number(e.target.value))}
                            className="bg-secondary text-xs sm:text-sm font-semibold rounded-md px-2 py-1.5 border-none outline-none focus:ring-2 focus:ring-primary shadow-sm"
                        >
                            <option value={70}>70% Target</option>
                            <option value={75}>75% Target</option>
                            <option value={80}>80% Target</option>
                            <option value={85}>85% Target</option>
                            <option value={90}>90% Target</option>
                        </select>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-primary font-bold tracking-widest uppercase hover:bg-primary/10 ml-1"
                            onClick={() => setShowDetails(!showDetails)}
                        >
                            {showDetails ? "Hide" : "Details"}
                        </Button>
                    </div>
                </div>

                {!showDetails ? (
                    /* The clean Card-based Progress Layout */
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom duration-500">
                        {visibleSubjects.map(s => {
                            const records = s.attendanceRecords || [];
                            const T_past = calculatePastClasses(s.courseCodes, records);
                            const T_full = calculateTotalSemesterClasses(s.courseCodes);
                            const AH = calculateAttendedClasses(s.courseCodes, records);
                            const pct = T_past > 0 ? (AH / T_past) * 100 : 0;

                            const statusMsg = getStatusMessage(T_past, T_full, AH, targetAttendance);
                            const isDanger = T_past > 0 && pct < targetAttendance;

                            return (
                                <Card key={s.id} className="border-0 shadow-xl bg-white rounded-[2rem] overflow-hidden group">
                                    <div className="p-6">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex flex-col">
                                                <h4 className="font-black text-foreground text-base tracking-tight leading-tight">
                                                    {s.courseName}
                                                </h4>
                                                <span className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest mt-1">{s.displayCourseCode}</span>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className={`font-black text-xl tracking-tighter ${isDanger ? 'text-red-500' : 'text-emerald-600'}`}>
                                                    {Math.round(pct)}%
                                                </span>
                                                <span className="text-[9px] font-black text-muted-foreground/30 uppercase tracking-widest">AH%</span>
                                            </div>
                                        </div>

                                        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden mb-4 shadow-inner">
                                            <div
                                                className={`h-full rounded-full transition-all duration-1000 ${T_past > 0 ? (isDanger ? 'bg-red-500' : 'bg-emerald-500') : 'bg-slate-200'}`}
                                                style={{ width: `${T_past > 0 ? Math.min(pct, 100) : 0}%` }}
                                            />
                                        </div>

                                        <div className="flex justify-between items-center">
                                            <div className={`text-[10px] font-black flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${isDanger ? 'bg-red-50 border-red-500/10 text-red-600' : 'bg-emerald-50 border-emerald-500/10 text-emerald-600'}`}>
                                                {!isDanger ? <TrendingUp className="w-3.5 h-3.5" /> : <CalendarOff className="w-3.5 h-3.5 opacity-60" />}
                                                {statusMsg.text}
                                            </div>
                                            <div className="text-[10px] font-black text-muted-foreground/30 uppercase tracking-widest">
                                                {AH}/{T_full} hrs
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            );
                        })}
                    </div>
                ) : (
                    /* Detailed Mobile Cards / Desktop Table */
                    <div className="space-y-6 animate-in fade-in duration-500">
                        {/* Mobile Details View */}
                        <div className="md:hidden space-y-4">
                            {visibleSubjects.map((s, idx) => {
                                const records = s.attendanceRecords || [];
                                const TH = records.filter(r => r.status === "PRESENT" || r.status === "ABSENT").length;
                                const AH = calculateAttendedClasses(s.courseCodes, records);
                                const pct = TH > 0 ? (AH / TH) * 100 : 0;
                                const isDanger = TH > 0 && pct < targetAttendance;

                                return (
                                    <Card key={s.id} className="border-0 shadow-xl bg-white rounded-[2rem] overflow-hidden">
                                        <div className="p-6">
                                            <div className="flex justify-between items-center mb-6 pb-3 border-b border-border/5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center font-black text-xs text-slate-400 border border-slate-200/50">
                                                        {idx + 1}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <h4 className="font-black text-sm text-foreground tracking-tight leading-tight">{s.courseName}</h4>
                                                        <span className="text-[9px] font-black text-muted-foreground/40 uppercase tracking-widest">{s.displayCourseCode}</span>
                                                    </div>
                                                </div>
                                                <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${isDanger ? 'bg-red-50 text-red-600 border border-red-500/10' : 'bg-emerald-50 text-emerald-600 border border-emerald-500/10'}`}>
                                                    {pct.toFixed(1)}%
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-3 gap-4">
                                                <div className="flex flex-col items-center p-3 bg-slate-50 rounded-2xl border border-slate-200/50">
                                                    <span className="text-[10px] font-black text-muted-foreground uppercase mb-1">TH</span>
                                                    <span className="text-sm font-black text-foreground">{TH}</span>
                                                </div>
                                                <div className="flex flex-col items-center p-3 bg-emerald-50/50 rounded-2xl border border-emerald-500/10">
                                                    <span className="text-[10px] font-black text-emerald-600 uppercase mb-1">AH</span>
                                                    <span className="text-sm font-black text-emerald-700">{AH}</span>
                                                </div>
                                                <div className="flex flex-col items-center p-3 bg-red-50/50 rounded-2xl border border-red-500/10">
                                                    <span className="text-[10px] font-black text-red-600 uppercase mb-1">NA</span>
                                                    <span className="text-sm font-black text-red-700">{TH - AH}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                );
                            })}

                            {/* Total Card on Mobile */}
                            {(() => {
                                const stats = visibleSubjects.map(s => {
                                    const records = s.attendanceRecords || [];
                                    return {
                                        TH: records.filter(r => r.status === "PRESENT" || r.status === "ABSENT").length,
                                        AH: calculateAttendedClasses(s.courseCodes, records)
                                    };
                                });
                                const totalTH = stats.reduce((a, s) => a + s.TH, 0);
                                const totalAH = stats.reduce((a, s) => a + s.AH, 0);
                                const totalPct = totalTH > 0 ? (totalAH / totalTH) * 100 : 0;

                                return (
                                    <Card className="border-0 shadow-2xl bg-indigo-600 text-white rounded-[2rem] overflow-hidden">
                                        <div className="p-6">
                                            <div className="flex justify-between items-center mb-4 pb-3 border-b border-indigo-500/30">
                                                <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Cumulative Analysis</span>
                                                <span className="text-2xl font-black">{totalPct.toFixed(2)}%</span>
                                            </div>
                                            <div className="grid grid-cols-3 gap-4">
                                                <div className="text-center">
                                                    <div className="text-[10px] font-black uppercase opacity-40 mb-1">Total T</div>
                                                    <div className="text-lg font-black">{totalTH}</div>
                                                </div>
                                                <div className="text-center">
                                                    <div className="text-[10px] font-black uppercase opacity-40 mb-1">Total A</div>
                                                    <div className="text-lg font-black">{totalAH}</div>
                                                </div>
                                                <div className="text-center">
                                                    <div className="text-[10px] font-black uppercase opacity-40 mb-1">Diff</div>
                                                    <div className="text-lg font-black">{totalTH - totalAH}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                );
                            })()}
                        </div>

                        {/* Desktop Table View */}
                        <Card className="hidden md:block border-0 shadow-2xl bg-white rounded-[2.5rem] overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left border-collapse">
                                    <thead className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/40 border-b border-border/10 bg-[#f8fafd]/50">
                                        <tr>
                                            <th className="px-8 py-6 text-center w-20">ID</th>
                                            <th className="px-8 py-6">Course Identity</th>
                                            <th className="px-8 py-6 text-center">TH</th>
                                            <th className="px-8 py-6 text-center">AH</th>
                                            <th className="px-8 py-6 text-center">NA</th>
                                            <th className="px-8 py-6 text-right">AH%</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleSubjects.map((s, idx) => {
                                            const records = s.attendanceRecords || [];
                                            const TH = records.filter(r => r.status === "PRESENT" || r.status === "ABSENT").length;
                                            const AH = calculateAttendedClasses(s.courseCodes, records);
                                            const pct = TH > 0 ? (AH / TH) * 100 : 0;
                                            const isDanger = TH > 0 && pct < targetAttendance;

                                            return (
                                                <tr key={s.id} className="border-b border-border/5 hover:bg-[#f8fafd] transition-colors group">
                                                    <td className="px-8 py-8 text-center text-muted-foreground/30 font-black">{idx + 1}</td>
                                                    <td className="px-8 py-8">
                                                        <div className="flex flex-col">
                                                            <span className="font-black text-foreground text-sm tracking-tight">{s.courseName}</span>
                                                            <span className="text-[10px] font-black text-muted-foreground/30 uppercase mt-1 tracking-widest">{s.displayCourseCode}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-8 text-center text-foreground font-black opacity-60">{TH}</td>
                                                    <td className="px-8 py-8 text-center text-emerald-600 font-black">{AH}</td>
                                                    <td className="px-8 py-8 text-center text-red-500 font-black opacity-60">{TH - AH}</td>
                                                    <td className={`px-8 py-8 text-right font-black ${isDanger ? 'text-red-500' : 'text-emerald-600'}`}>
                                                        {pct.toFixed(2)}%
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {/* Total Row */}
                                        {(() => {
                                            const stats = visibleSubjects.map(s => {
                                                const records = s.attendanceRecords || [];
                                                return {
                                                    TH: records.filter(r => r.status === "PRESENT" || r.status === "ABSENT").length,
                                                    AH: calculateAttendedClasses(s.courseCodes, records)
                                                };
                                            });
                                            const totalTH = stats.reduce((a, s) => a + s.TH, 0);
                                            const totalAH = stats.reduce((a, s) => a + s.AH, 0);
                                            const totalPct = totalTH > 0 ? (totalAH / totalTH) * 100 : 0;

                                            return (
                                                <tr className="bg-slate-50 border-t border-border/20">
                                                    <td colSpan={2} className="px-8 py-8 text-right text-[11px] font-black uppercase tracking-widest text-muted-foreground">Cumulative Total</td>
                                                    <td className="px-8 py-8 text-center font-black text-foreground">{totalTH}</td>
                                                    <td className="px-8 py-8 text-center font-black text-emerald-600">{totalAH}</td>
                                                    <td className="px-8 py-8 text-center font-black text-red-500">{totalTH - totalAH}</td>
                                                    <td className={`px-8 py-8 text-right font-black text-lg ${totalPct < targetAttendance ? 'text-red-600' : 'text-emerald-700'}`}>{totalPct.toFixed(2)}%</td>
                                                </tr>
                                            );
                                        })()}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>
                )}
                {subjects.length > 0 && (
                    <div className="flex justify-center gap-4 mt-8 print:hidden">
                        <Button variant="outline" size="lg" className="h-11 px-8 gap-2 border-primary/20 hover:bg-primary/5 text-primary" onClick={handleExport}>
                            <FileText className="w-5 h-5" /> Export
                        </Button>
                        <Button variant="outline" size="lg" className="h-11 px-8 gap-2 border-primary/20 hover:bg-primary/5 text-primary" onClick={handlePrint}>
                            <Printer className="w-5 h-5" /> Print
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
