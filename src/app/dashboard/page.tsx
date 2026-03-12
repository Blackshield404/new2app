"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, AlertTriangle, PlusCircle, CalendarDays, ArrowRight, TrendingUp, Bell } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getAttendanceBySubject } from "@/lib/actions/attendance";
import { getTimetable } from "@/lib/actions/timetable";
import { getUserProfile } from "@/lib/actions/profile";
import { useNotifications } from "@/components/notifications/NotificationProvider";

export default function DashboardOverview() {
    const { sendTestNotification } = useNotifications();
    const [data, setData] = useState({
        overallPercentage: 0,
        totalHours: 0,
        attendedHours: 0,
        subjectsCount: 0,
        atRisk: 0,
    });

    const [loading, setLoading] = useState(true);
    const [attendanceStartDate, setAttendanceStartDate] = useState<string | null>(null);
    const [attendanceEndDate, setAttendanceEndDate] = useState<string | null>(null);
    const [, setUserId] = useState("");

    const calculatePastClasses = useCallback((courseCodes: string[], records: { status: string; date: string | Date; courseCode?: string; subjectId?: string; subject?: { courseCode: string } }[], timetable: { subject: { courseCode: string }; dayOfWeek: string }[]) => {
        const semesterStart = attendanceStartDate ? new Date(attendanceStartDate) : new Date(2026, 0, 7);
        semesterStart.setHours(0, 0, 0, 0);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (today < semesterStart) return 0;
        const endDateObj = attendanceEndDate ? new Date(attendanceEndDate) : new Date(2026, 4, 6);
        endDateObj.setHours(0, 0, 0, 0);
        const limitDate = new Date(today > endDateObj ? endDateObj : today);

        const subjectPeriods = timetable.filter(p => courseCodes.includes(p.subject.courseCode));
        if (subjectPeriods.length === 0) return 0;

        const dayMap: Record<string, number> = {
            "SUNDAY": 0, "MONDAY": 1, "TUESDAY": 2, "WEDNESDAY": 3, "THURSDAY": 4, "FRIDAY": 5, "SATURDAY": 6
        };
        const periodsPerDay = new Map<number, number>();
        subjectPeriods.forEach(p => {
            const dayNum = dayMap[p.dayOfWeek];
            periodsPerDay.set(dayNum, (periodsPerDay.get(dayNum) || 0) + 1);
        });

        const suspendedDates = new Set(records.filter(r => r.status === "SUSPENDED").map(r => {
            const d = new Date(r.date);
            return new Date(d.getTime() - (d.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
        }));
        const hasRecord = new Set(records.map(r => {
            const d = new Date(r.date);
            return new Date(d.getTime() - (d.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
        }));

        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        let count = 0;
        for (let d = new Date(semesterStart); d <= yesterday && d <= limitDate; d.setDate(d.getDate() + 1)) {
            const periodsOnDay = periodsPerDay.get(d.getDay()) || 0;
            if (periodsOnDay > 0) {
                const dStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
                if (!suspendedDates.has(dStr)) count += periodsOnDay;
            }
        }
        const todayStr = new Date(today.getTime() - (today.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
        const todayPeriods = periodsPerDay.get(today.getDay()) || 0;
        if (todayPeriods > 0 && hasRecord.has(todayStr) && !suspendedDates.has(todayStr)) {
            count += todayPeriods;
        }
        return count;
    }, [attendanceStartDate, attendanceEndDate]);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const calculateAttendedClasses = useCallback((courseCodes: string[], records: { status: string; courseCode?: string; subject?: { courseCode: string } }[], _timetable: { subject: { courseCode: string }; dayOfWeek: string }[]) => {
        // 1 record = 1 class attended
        return records.filter(r => r.status === "PRESENT" && courseCodes.includes(r.courseCode || r.subject?.courseCode || '')).length;
    }, []);

    const [subjectsData, setSubjectsData] = useState<{ courseName: string; courseCodes: string[]; currentPercentage: number; attended: number; pastTotal: number; guidance: string; riskStatus: string; displayCourseCode: string }[]>([]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_recentActivity, setRecentActivity] = useState<{ date: string | Date; status: string; courseName: string }[]>([]);
    const [todaySchedule, setTodaySchedule] = useState<{ subject: { courseCode: string; courseName: string }; startTime: string; endTime: string }[]>([]);

    const loadData = useCallback(async (uid: string) => {
        setLoading(true);
        const [attResult, ttResult] = await Promise.all([
            getAttendanceBySubject(uid),
            getTimetable(uid)
        ]);

        if (attResult.success && ttResult.success) {
            const subjects = (attResult.subjects || []) as ({ subjectGroupId?: string; id: string; courseName: string; courseCode: string; riskStatus?: string; attendanceRecords?: { status: string; date: Date; courseCode?: string; subject?: { courseCode: string } }[] })[];
            const timetable = ttResult.periods || [];

            // Group subjects by name or subjectGroupId
            const groups: Record<string, { id: string; courseName: string; integrationCode: string | null; courseCodes: string[]; attendanceRecords: { status: string; date: Date; courseCode?: string; subject?: { courseCode: string } }[]; riskStatus?: string }> = {};
            subjects.forEach(s => {
                const groupKey = s.subjectGroupId
                    ? `GROUP_${s.subjectGroupId.trim().toUpperCase()}`
                    : `NAME_${s.courseName.trim().toUpperCase()}`;

                if (!groups[groupKey]) {
                    groups[groupKey] = {
                        id: s.id,
                        courseName: s.courseName, // Always use original name
                        integrationCode: s.subjectGroupId || null,
                        courseCodes: [s.courseCode],
                        attendanceRecords: [...(s.attendanceRecords || [])],
                        riskStatus: s.riskStatus,
                    };
                } else {
                    if (!groups[groupKey].courseCodes.includes(s.courseCode)) {
                        groups[groupKey].courseCodes.push(s.courseCode);
                    }
                    if (s.attendanceRecords) {
                        groups[groupKey].attendanceRecords.push(...s.attendanceRecords);
                    }
                }
            });

            const groupedSubjects = Object.values(groups);

            let totalTh = 0;
            let totalAh = 0;
            let atRiskCount = 0;
            const target = 75;

            const processedSubjects = groupedSubjects.map(s => {
                const pastTotal = calculatePastClasses(s.courseCodes, s.attendanceRecords, timetable);
                const attended = calculateAttendedClasses(s.courseCodes, s.attendanceRecords, timetable);
                const currentPercentage = pastTotal > 0 ? (attended / pastTotal) * 100 : 100;

                totalTh += pastTotal;
                totalAh += attended;
                if (currentPercentage < target && pastTotal > 0) atRiskCount++;

                // Bunk Guidance
                let guidance = "";
                if (currentPercentage >= target) {
                    const maxBunk = Math.floor((attended - (target / 100) * pastTotal) / (target / 100));
                    guidance = maxBunk > 0 ? `Can bunk ${maxBunk}` : "Don't bunk";
                } else {
                    const needed = Math.ceil(((target / 100) * pastTotal - attended) / (1 - target / 100));
                    guidance = `Attend next ${needed}`;
                }

                // Determine risk status based on percentage
                const riskStatus = currentPercentage < target ? "DANGER" : currentPercentage < target + 5 ? "WARNING" : "SAFE";

                return {
                    ...s,
                    pastTotal,
                    attended,
                    currentPercentage,
                    guidance,
                    riskStatus,
                    displayCourseCode: s.courseCodes[0] // Only show first code as per user request
                };
            });

            // Extract last 5 activity events
            const allRecords: { date: string | Date; status: string; courseName: string }[] = [];
            groupedSubjects.forEach((s: { courseName: string; attendanceRecords: { status: string; date: Date; courseCode?: string; subject?: { courseCode: string } }[] }) => {
                s.attendanceRecords.forEach((r: { status: string; date: Date }) => {
                    if (r.status !== "SUSPENDED" && r.status !== "UNMARKED") {
                        allRecords.push({
                            ...r,
                            courseName: s.courseName,
                        });
                    }
                });
            });
            const sortedRecords = allRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

            const overall = totalTh > 0 ? Math.min(100, (totalAh / totalTh) * 100) : 0;

            // Identify Today's Schedule
            const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
            const todayName = days[new Date().getDay()];
            const todayClasses = timetable
                .filter(p => p.dayOfWeek === todayName)
                .sort((a, b) => {
                    const timeA = a.startTime.split(':').map(Number);
                    const timeB = b.startTime.split(':').map(Number);
                    return timeA[0] * 60 + timeA[1] - (timeB[0] * 60 + timeB[1]);
                });

            setData({
                overallPercentage: overall,
                totalHours: totalTh,
                attendedHours: totalAh,
                subjectsCount: groupedSubjects.length,
                atRisk: atRiskCount
            });
            setSubjectsData(processedSubjects);
            setRecentActivity(sortedRecords);
            setTodaySchedule(todayClasses);
        }
        setLoading(false);
    }, [calculatePastClasses, calculateAttendedClasses]);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const u = JSON.parse(storedUser);
            setUserId(u.id);
            // Load profile to get attendance date range
            getUserProfile(u.id).then((res) => {
                if (res.success && res.user) {
                    if (res.user.attendanceStartDate) setAttendanceStartDate(String(res.user.attendanceStartDate));
                    if (res.user.attendanceEndDate) setAttendanceEndDate(String(res.user.attendanceEndDate));
                }
            });
            loadData(u.id);
        }
    }, [loadData]);

    if (loading) {
        return (
            <div className="space-y-8 animate-pulse p-10 bg-[#f8fafd] min-h-screen">
                <div className="h-12 w-full bg-white rounded-2xl mb-10 shadow-sm border border-border/20"></div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-white rounded-3xl shadow-sm border border-border/20"></div>)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-10">
                    <div className="lg:col-span-2 h-[400px] bg-white rounded-3xl shadow-sm border border-border/20"></div>
                    <div className="h-[400px] bg-white rounded-3xl shadow-sm border border-border/20"></div>
                </div>
            </div>
        );
    }

    const isEmpty = data.subjectsCount === 0;

    // Helper components for charts
    const BarChart = ({ subjects }: { subjects: { currentPercentage: number; courseCodes: string[] }[] }) => {
        const maxVal = Math.max(...subjects.map(s => s.currentPercentage), 100);
        return (
            <div className="flex items-end justify-between h-64 gap-3 mt-8">
                {subjects.slice(0, 12).map((s, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                        <div
                            className="w-full bg-[#e9defc] rounded-t-lg transition-all duration-500 hover:bg-[#7b2cbf] relative"
                            style={{ height: `${(s.currentPercentage / maxVal) * 100}%` }}
                        >
                            <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-background border border-border/50 px-2 py-1 rounded text-[10px] font-black z-10 whitespace-nowrap shadow-xl">
                                {Math.round(s.currentPercentage)}%
                            </div>
                        </div>
                        <span className="text-[10px] font-black tracking-widest text-muted-foreground/60 mt-3 truncate w-full text-center">
                            {s.courseCodes[0].substring(0, 3)}
                        </span>
                    </div>
                ))}
            </div>
        );
    };

    const DoughnutChart = ({ data }: { data: { subjectsCount: number; overallPercentage: number } }) => {
        const total = data.subjectsCount;
        const safe = subjectsData.filter(s => s.riskStatus === "SAFE").length;
        const warning = subjectsData.filter(s => s.riskStatus === "WARNING").length;
        const danger = subjectsData.filter(s => s.riskStatus === "DANGER").length;

        const safePer = (safe / total) * 100;
        const warningPer = (warning / total) * 100;
        const dangerPer = (danger / total) * 100;

        return (
            <div className="relative w-48 h-48 mx-auto mt-8">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f1f5f9" strokeWidth="12" />
                    {/* Safe */}
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#7b2cbf" strokeWidth="12"
                        strokeDasharray={`${safePer * 2.51} 251`} strokeLinecap="round" />
                    {/* Warning */}
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#fb8500" strokeWidth="12"
                        strokeDasharray={`${warningPer * 2.51} 251`} strokeDashoffset={`-${safePer * 2.51}`} strokeLinecap="round" />
                    {/* Danger */}
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#ef4444" strokeWidth="12"
                        strokeDasharray={`${dangerPer * 2.51} 251`} strokeDashoffset={`-${(safePer + warningPer) * 2.51}`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[10px] font-black text-muted-foreground/60 uppercase tracking-widest leading-none mb-1">Status</span>
                    <span className="text-2xl font-black text-foreground leading-none">{Math.round(data.overallPercentage)}%</span>
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-[#f8fafd] -m-4 md:-m-6 p-4 md:p-6 animate-in fade-in duration-700 pb-32">
            {/* Main Stats Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 mb-8 md:mb-10">
                {/* Overall Attendance (Red) */}
                <Card className="border-0 shadow-xl shadow-red-500/5 bg-white rounded-[2rem] overflow-hidden group hover:-translate-y-1 transition-all duration-300 relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#fee2e2]/30 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl group-hover:scale-125 transition-transform duration-500"></div>
                    <CardContent className="p-8">
                        <span className="text-[11px] font-black text-[#ef4444]/80 uppercase tracking-[0.1em]">Overall Attendance</span>
                        <div className="flex items-baseline gap-1 mt-3">
                            <span className="text-4xl font-black text-foreground tracking-tighter">
                                {data.overallPercentage.toFixed(1)}
                            </span>
                            <span className="text-xl font-bold text-muted-foreground/30">%</span>
                        </div>
                        <div className="flex items-center gap-2 mt-6">
                            <div className="p-1 rounded-lg bg-red-100/80 text-[#ef4444]">
                                <TrendingUp className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] font-black text-muted-foreground tracking-wide uppercase">
                                <span className="text-[#ef4444] pr-1">12.8%</span> consistency
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Total Hours (Blue) */}
                <Card className="border-0 shadow-xl shadow-blue-500/5 bg-white rounded-[2rem] overflow-hidden group hover:-translate-y-1 transition-all duration-300 relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#d9f2fd]/30 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl group-hover:scale-125 transition-transform duration-500"></div>
                    <CardContent className="p-8">
                        <span className="text-[11px] font-black text-[#00a3e0]/80 uppercase tracking-[0.1em]">Engaged Hours</span>
                        <div className="flex items-baseline gap-1 mt-3">
                            <span className="text-4xl font-black text-foreground tracking-tighter">
                                {data.attendedHours}
                            </span>
                            <span className="text-xl font-bold text-muted-foreground/30">/ {data.totalHours}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-6">
                            <div className="p-1 rounded-lg bg-blue-100/80 text-[#00a3e0]">
                                <TrendingUp className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] font-black text-muted-foreground tracking-wide uppercase">
                                <span className="text-[#00a3e0] pr-1">8.4%</span> volume inc.
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* At-Risk (Purple) */}
                <Card className="border-0 shadow-xl shadow-purple-500/5 bg-white rounded-[2rem] overflow-hidden group hover:-translate-y-1 transition-all duration-300 relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#e9defc]/30 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl group-hover:scale-125 transition-transform duration-500"></div>
                    <CardContent className="p-8">
                        <span className="text-[11px] font-black text-[#7b2cbf]/80 uppercase tracking-[0.1em]">At-Risk Threshold</span>
                        <div className="flex items-baseline gap-1 mt-3">
                            <span className="text-4xl font-black text-foreground tracking-tighter">
                                {data.atRisk}
                            </span>
                            <span className="text-xl font-bold text-muted-foreground/30">Courses</span>
                        </div>
                        <div className="flex items-center gap-2 mt-6">
                            <div className="p-1 rounded-lg bg-purple-100/80 text-[#7b2cbf]">
                                <TrendingUp className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-[10px] font-black text-muted-foreground tracking-wide uppercase">
                                <span className="text-[#7b2cbf] pr-1">75%</span> recovery target
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Subjects (Orange) */}
                <Card className="border-0 shadow-xl shadow-orange-500/5 bg-white rounded-[2rem] overflow-hidden group hover:-translate-y-1 transition-all duration-300 relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#fff1de]/30 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl group-hover:scale-125 transition-transform duration-500"></div>
                    <CardContent className="p-5 md:p-8">
                        <span className="text-[10px] md:text-[11px] font-black text-[#fb8500]/80 uppercase tracking-tight md:tracking-[0.1em]">Curriculum Depth</span>
                        <div className="flex items-baseline gap-1 mt-2 md:mt-3">
                            <span className="text-2xl md:text-4xl font-black text-foreground tracking-tighter">
                                {data.subjectsCount}
                            </span>
                            <span className="text-sm md:text-xl font-bold text-muted-foreground/30">Active</span>
                        </div>
                        <div className="flex items-center gap-2 mt-4 md:mt-6">
                            <div className="p-1 rounded-lg bg-orange-100/80 text-[#fb8500]">
                                <TrendingUp className="w-3 md:w-3.5 h-3 md:h-3.5" />
                            </div>
                            <span className="text-[9px] md:text-[10px] font-black text-muted-foreground tracking-wide uppercase">
                                <span className="text-[#fb8500] pr-1">100%</span> track
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {isEmpty ? (
                <div className="px-4">
                    <Card className="border-0 shadow-xl bg-white rounded-[3rem] overflow-hidden">
                        <CardContent className="flex flex-col items-center justify-center py-32 text-center space-y-8">
                            <div className="bg-[#f8fafd] p-12 rounded-[2.5rem] shadow-inner">
                                <CalendarDays className="h-20 w-20 text-indigo-500/40" />
                            </div>
                            <div className="max-w-[450px]">
                                <h3 className="text-3xl font-black text-foreground mb-4 tracking-tight">Intelligence Engine Standby</h3>
                                <p className="text-muted-foreground/60 text-lg leading-relaxed font-medium">
                                    Initialize your academic timetable to activate automated attendance tracking and smart insights.
                                </p>
                            </div>
                            <Link href="/dashboard/timetable">
                                <Button size="lg" className="rounded-2xl gap-3 h-16 px-12 shadow-xl bg-indigo-600 hover:bg-indigo-700 hover:scale-105 transition-all duration-300 font-black text-lg">
                                    <PlusCircle className="h-6 w-6" />
                                    Launch Scheduler
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <div className="space-y-10 px-4">
                    {/* Charts Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <Card className="lg:col-span-2 border-0 shadow-xl bg-white rounded-[2.5rem] p-10 group">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-2">
                                <div>
                                    <h3 className="text-2xl font-black text-foreground tracking-tight">Attendance Dynamics</h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-[#7b2cbf] bg-[#e9defc] px-3 py-1 rounded-full border border-[#7b2cbf]/10">Curriculum Data</span>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">Real-time update</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-8 pr-4">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 leading-none mb-1.5">• Total Subjects</span>
                                        <span className="text-lg font-black text-foreground leading-none">{data.subjectsCount} subjects</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 leading-none mb-1.5">• Avg. Percent</span>
                                        <span className="text-lg font-black text-indigo-600 leading-none">{Math.round(data.overallPercentage)}%</span>
                                    </div>
                                </div>
                            </div>
                            <BarChart subjects={subjectsData} />
                        </Card>

                        <Card className="border-0 shadow-xl bg-white rounded-[2.5rem] p-10 group overflow-hidden relative">
                            <div className="flex justify-between items-center mb-10">
                                <h3 className="text-2xl font-black text-foreground tracking-tight">Safety Analysis</h3>
                                <div className="px-3 py-1 bg-[#f8fafd] border border-border/40 rounded-full">
                                    <span className="text-[9px] font-black text-muted-foreground uppercase">Current Week</span>
                                </div>
                            </div>
                            <DoughnutChart data={data} />
                            <div className="mt-12 space-y-4">
                                <div className="flex items-center justify-between group/item cursor-default">
                                    <div className="flex items-center gap-4">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#7b2cbf] shadow-sm shadow-[#7b2cbf]/40"></div>
                                        <span className="text-[11px] font-black text-muted-foreground/80 tracking-wide uppercase">Safe Mode</span>
                                    </div>
                                    <span className="text-[11px] font-black text-foreground">{subjectsData.filter(s => s.riskStatus === "SAFE").length} Sub.</span>
                                </div>
                                <div className="flex items-center justify-between group/item cursor-default">
                                    <div className="flex items-center gap-4">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#fb8500] shadow-sm shadow-[#fb8500]/40"></div>
                                        <span className="text-[11px] font-black text-muted-foreground/80 tracking-wide uppercase">Warning Area</span>
                                    </div>
                                    <span className="text-[11px] font-black text-foreground">{subjectsData.filter(s => s.riskStatus === "WARNING").length} Sub.</span>
                                </div>
                                <div className="flex items-center justify-between group/item cursor-default">
                                    <div className="flex items-center gap-4">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#ef4444] shadow-sm shadow-[#ef4444]/40"></div>
                                        <span className="text-[11px] font-black text-muted-foreground/80 tracking-wide uppercase">Critical Danger</span>
                                    </div>
                                    <span className="text-[11px] font-black text-foreground">{subjectsData.filter(s => s.riskStatus === "DANGER").length} Sub.</span>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Today's Agenda (Integrated into clean design) */}
                    {todaySchedule.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom duration-700 delay-300">
                            <div className="flex items-center gap-4 mb-8">
                                <div className="p-3 rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
                                    <CalendarDays className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-foreground tracking-tight underline elevation-1 underline-offset-[12px] decoration-indigo-600/30 decoration-4">Today&apos;s Protocol</h3>
                                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60 mt-2">
                                        {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-nowrap overflow-x-auto gap-6 pb-6 no-scrollbar scroll-smooth">
                                {todaySchedule.map((p, idx) => (
                                    <div key={idx} className="min-w-[300px] bg-white rounded-[2.5rem] p-1 transition-all hover:scale-[1.02] active:scale-95 shadow-xl shadow-indigo-500/5 group border border-border/5">
                                        <div className="p-7">
                                            <div className="flex items-center gap-5 mb-6">
                                                <div className="w-14 h-14 rounded-2xl bg-[#f8fafd] border border-border/20 flex flex-col items-center justify-center shadow-sm group-hover:bg-[#e9defc] group-hover:border-[#7b2cbf]/20 transition-all duration-500">
                                                    <span className="text-[9px] font-black text-muted-foreground/40 leading-none mb-1">UNIT</span>
                                                    <span className="text-xl font-black text-foreground group-hover:text-[#7b2cbf]">{idx + 1}</span>
                                                </div>
                                                <div className="space-y-1 overflow-hidden">
                                                    <h4 className="font-black text-foreground text-lg tracking-tight truncate group-hover:text-indigo-600 transition-colors">
                                                        {subjectsData.find(s => s.courseCodes.includes(p.subject.courseCode))?.courseName || p.subject.courseName}
                                                    </h4>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] font-black text-muted-foreground/60 uppercase">{p.startTime} — {p.endTime}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between pt-5 border-t border-muted/30">
                                                <span className="text-[10px] font-black text-indigo-600/60 uppercase tracking-widest bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-600/5">{p.subject.courseCode}</span>
                                                <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-500/10">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                                    <span className="text-[9px] font-black text-emerald-700 uppercase tracking-wider">Active Path</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Refined Performance Matrix */}
                    <div className="space-y-6">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            <div>
                                <h3 className="text-2xl font-black text-foreground tracking-tight">Course Intelligence</h3>
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-50 mt-1">Detailed Subject Analysis</p>
                            </div>
                            <div className="flex items-center gap-3 w-full md:w-auto">
                                <Button
                                    onClick={() => {
                                        window.dispatchEvent(new CustomEvent("trigger-attendance-demo"));
                                        sendTestNotification();
                                    }}
                                    size="sm"
                                    className="flex-1 md:flex-none rounded-2xl bg-purple-50 border-purple-200 text-purple-600 font-black text-[10px] uppercase h-12 px-5 gap-2 hover:bg-purple-100"
                                >
                                    <Bell className="w-3.5 h-3.5" /> Demo
                                </Button>
                                <Link href="/dashboard/attendance/course-wise" className="flex-1 md:flex-none">
                                    <Button size="sm" variant="outline" className="w-full rounded-2xl bg-white border-border/40 font-black text-[10px] uppercase h-12 px-5 gap-2">
                                        Insights <ArrowRight className="w-3.5 h-3.5" />
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Mobile Card Stack / Desktop Table */}
                        <div className="grid grid-cols-1 gap-4">
                            {subjectsData.map((s, idx) => (
                                <Card key={idx} className="border-0 shadow-xl bg-white rounded-[2rem] overflow-hidden md:hidden">
                                    <div className="p-6 space-y-6">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${s.riskStatus === 'DANGER' ? 'bg-red-50 text-red-500' : 'bg-[#e9defc]/40 text-[#7b2cbf]/60'}`}>
                                                    <BookOpen className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-base text-foreground tracking-tight leading-tight">{s.courseName}</h4>
                                                    <span className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">{s.displayCourseCode}</span>
                                                </div>
                                            </div>
                                            <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${s.riskStatus === 'SAFE' ? 'bg-emerald-50 text-emerald-600 border border-emerald-500/10' : s.riskStatus === 'WARNING' ? 'bg-amber-50 text-amber-600 border border-amber-500/10' : 'bg-red-50 text-red-600 border border-red-500/10'}`}>
                                                {s.riskStatus}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/5">
                                            <div className="space-y-1">
                                                <span className="text-[9px] font-black text-muted-foreground/40 uppercase tracking-widest leading-none">Attendance</span>
                                                <div className="flex items-baseline gap-1">
                                                    <span className={`text-xl font-black ${s.currentPercentage < 75 ? 'text-red-500' : 'text-foreground'}`}>{Math.round(s.currentPercentage)}%</span>
                                                    <span className="text-[10px] font-bold text-muted-foreground/30">{s.attended}/{s.pastTotal}</span>
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <span className="text-[9px] font-black text-muted-foreground/40 uppercase tracking-widest leading-none">Guidance</span>
                                                <div className={`text-[10px] font-black uppercase tracking-tight flex items-center gap-1.5 ${s.guidance.includes('bunk') ? 'text-emerald-600' : 'text-red-600'}`}>
                                                    {s.guidance.includes('bunk') ? <TrendingUp className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                                                    {s.guidance}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="w-full h-2 bg-secondary/50 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-1000 ${s.currentPercentage < 75 ? 'bg-red-500' : 'bg-primary'}`}
                                                style={{ width: `${Math.min(s.currentPercentage, 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                </Card>
                            ))}

                            {/* Desktop Table View */}
                            <Card className="hidden md:block border-0 shadow-2xl bg-white rounded-[3rem] overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="text-[10px] uppercase tracking-widest font-black text-muted-foreground/40 border-b border-border/10 bg-[#f8fafd]/50">
                                            <tr>
                                                <th className="px-10 py-6">Identity</th>
                                                <th className="px-10 py-6">Engagement</th>
                                                <th className="px-10 py-6 text-center">Guidance</th>
                                                <th className="px-10 py-6 text-right">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {subjectsData.map((s, idx) => (
                                                <tr key={idx} className="border-b border-border/5 hover:bg-[#f8fafd] transition-all group">
                                                    <td className="px-10 py-8">
                                                        <div className="flex items-center gap-5">
                                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${s.riskStatus === 'DANGER' ? 'bg-red-50 text-red-500' : 'bg-primary/5 text-primary'}`}>
                                                                <BookOpen className="w-6 h-6" />
                                                            </div>
                                                            <div>
                                                                <h4 className="font-black text-base text-foreground tracking-tight leading-tight">{s.courseName}</h4>
                                                                <span className="text-[10px] font-black text-muted-foreground/30 uppercase tracking-widest">{s.displayCourseCode}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-10 py-8">
                                                        <div className="flex flex-col gap-2">
                                                            <div className="flex items-baseline gap-2">
                                                                <span className={`text-xl font-black ${s.currentPercentage < 75 ? 'text-red-500' : 'text-foreground'}`}>{Math.round(s.currentPercentage)}%</span>
                                                                <span className="text-[10px] font-bold text-muted-foreground/30">{s.attended}/{s.pastTotal} hrs</span>
                                                            </div>
                                                            <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full ${s.currentPercentage < 75 ? 'bg-red-500' : 'bg-primary'}`}
                                                                    style={{ width: `${Math.min(s.currentPercentage, 100)}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-10 py-8 text-center text-[10px] font-black uppercase">
                                                        <div className={cn("inline-flex items-center gap-2 px-4 py-2 rounded-xl", s.guidance.includes('bunk') ? "text-emerald-600 bg-emerald-50" : "text-red-600 bg-red-50")}>
                                                            {s.guidance}
                                                        </div>
                                                    </td>
                                                    <td className="px-10 py-8 text-right">
                                                        <span className={cn("text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-xl", s.riskStatus === 'SAFE' ? "bg-emerald-50 text-emerald-600" : s.riskStatus === 'WARNING' ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600")}>
                                                            {s.riskStatus}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </Card>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
