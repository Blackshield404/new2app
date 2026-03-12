"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, RefreshCw, CalendarOff, Printer, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getDailyAttendance } from "@/lib/actions/attendance";
import * as XLSX from "xlsx";

export default function DailyAttendancePage() {
    const [dailyRecords, setDailyRecords] = useState<{ date: string, periods: ({ status: string, subjectId: string } | null)[] }[]>([]);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const loadRecords = useCallback(async (uid: string, start?: string, end?: string) => {
        setLoading(true);
        const result = await getDailyAttendance(uid, start || undefined, end || undefined);
        if (result.success) {
            setDailyRecords(result.dailyRecords || []);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const u = JSON.parse(storedUser);
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setUserId(u.id);
            loadRecords(u.id);
        }
    }, [loadRecords]);

    function handleSearch() {
        if (!userId) return;
        loadRecords(userId, startDate, endDate);
    }

    function handleReset() {
        if (!userId) return;
        setStartDate("");
        setEndDate("");
        loadRecords(userId);
    }

    function handleExport() {
        if (dailyRecords.length === 0) return;
        const headers = ["DATES", ...Array.from({ length: 8 }, (_, i) => `HOUR ${i + 1}`)];

        const rows = dailyRecords.map((day) => {
            const rowParams = [new Date(day.date).toLocaleDateString("en-GB").replace(/\//g, "-")];
            day.periods.forEach((p: { status: string } | null) => {
                if (!p) rowParams.push("");
                else if (p.status === "UNMARKED") rowParams.push("-");
                else rowParams.push(p.status === "PRESENT" ? "P" : "A");
            });
            return rowParams;
        });

        const dateString = startDate && endDate
            ? ` (${new Date(startDate).toLocaleDateString("en-GB").replace(/\//g, "-")} to ${new Date(endDate).toLocaleDateString("en-GB").replace(/\//g, "-")})`
            : "";

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
        XLSX.utils.book_append_sheet(wb, ws, "Daily Report");
        XLSX.writeFile(wb, `daily_attendance${dateString}.xlsx`);
    }

    function handlePrint() {
        window.print();
    }

    return (
        <div className="space-y-6 animate-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-foreground uppercase tracking-widest text-sm text-muted-foreground mb-4">Daily Attendance</h2>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                    <Card className="shadow-xl bg-white rounded-2xl border-0 overflow-hidden">
                        <CardContent className="p-4 flex flex-col w-full h-full justify-center min-h-[80px]">
                            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 opacity-60">From Date</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="text-sm font-bold bg-transparent outline-none border-none p-0 focus:ring-0"
                            />
                        </CardContent>
                    </Card>
                    <Card className="shadow-xl bg-white rounded-2xl border-0 overflow-hidden">
                        <CardContent className="p-4 flex flex-col w-full h-full justify-center min-h-[80px]">
                            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 opacity-60">To Date</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="text-sm font-bold bg-transparent outline-none border-none p-0 focus:ring-0"
                            />
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-center gap-3 pt-2">
                    <Button variant="outline" className="rounded-2xl h-12 px-6 gap-2 border-border/40 font-black text-[10px] uppercase tracking-widest hover:bg-muted" onClick={handleReset}>
                        <RefreshCw className="w-4 h-4" /> Reset
                    </Button>
                    <Button className="rounded-2xl h-12 px-10 gap-2 bg-indigo-600 hover:bg-indigo-700 font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-600/20" onClick={handleSearch}>
                        <Search className="w-4 h-4" /> Search
                    </Button>
                </div>
            </div>

            {/* Action Buttons */}
            {dailyRecords.length > 0 && (
                <div className="flex justify-end gap-3 px-1 print:hidden">
                    <Button variant="outline" className="rounded-xl h-10 px-4 gap-2 border-border/40 font-black text-[10px] uppercase tracking-widest hover:bg-muted" onClick={handlePrint}>
                        <Printer className="w-4 h-4" /> Print
                    </Button>
                    <Button variant="outline" className="rounded-xl h-10 px-4 gap-2 border-border/40 font-black text-[10px] uppercase tracking-widest hover:bg-muted" onClick={handleExport}>
                        <FileText className="w-4 h-4" /> Export
                    </Button>
                </div>
            )}

            {/* Data View */}
            {loading ? (
                <div className="animate-pulse space-y-4 px-1">
                    {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 bg-white rounded-3xl shadow-sm w-full"></div>)}
                </div>
            ) : dailyRecords.length === 0 ? (
                <Card className="border-0 shadow-xl bg-white rounded-[3rem] mt-4 overflow-hidden">
                    <CardContent className="flex flex-col items-center justify-center py-24 text-center space-y-8">
                        <div className="bg-[#f8fafd] p-10 rounded-[2.5rem] shadow-inner">
                            <CalendarOff className="h-16 w-16 text-indigo-500/40" />
                        </div>
                        <div className="max-w-[320px]">
                            <h3 className="text-2xl font-black text-foreground mb-3 tracking-tight">Vortex Empty</h3>
                            <p className="text-muted-foreground/60 text-sm leading-relaxed font-medium">
                                No temporal data detected for this coordinate. Adjust your range.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <div className="px-1 space-y-6">
                    {/* Mobile Card Stack */}
                    <div className="md:hidden space-y-4">
                        {dailyRecords.map((day) => (
                            <Card key={day.date} className="border-0 shadow-xl bg-white rounded-[2rem] overflow-hidden">
                                <div className="p-5">
                                    <div className="flex justify-between items-center mb-5 pb-3 border-b border-border/5">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-[0.2em] leading-none mb-1">Temporal Key</span>
                                            <span className="text-lg font-black text-foreground">
                                                {new Date(day.date).toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric' })}
                                            </span>
                                        </div>
                                        <div className="px-3 py-1 bg-indigo-50 rounded-lg border border-indigo-600/5">
                                            <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">Active Report</span>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-4 gap-2.5">
                                        {day.periods.map((p: { status: string; subjectId: string } | null, idx: number) => {
                                            const status = !p ? 'NONE' : p.status;
                                            const isP = status === 'PRESENT';
                                            const isA = status === 'ABSENT';

                                            return (
                                                <div key={idx} className={`aspect-square rounded-2xl flex flex-col items-center justify-center transition-all ${isP ? 'bg-emerald-50 text-emerald-600 border border-emerald-500/10' :
                                                    isA ? 'bg-red-50 text-red-600 border border-red-500/10' :
                                                        'bg-slate-50 text-slate-300 border border-slate-200/50'
                                                    }`}>
                                                    <span className="text-[8px] font-black uppercase tracking-tighter opacity-40 mb-0.5">H{idx + 1}</span>
                                                    <span className="text-xs font-black">{isP ? 'P' : isA ? 'A' : p?.status === 'UNMARKED' ? '-' : ''}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {day.periods.some(p => p && 'subject' in p && (p as Record<string, unknown>).subject) && (
                                        <div className="mt-4 pt-4 border-t border-border/5">
                                            <div className="flex flex-wrap gap-1.5">
                                                {Array.from(new Set(day.periods.filter(p => p && 'subject' in p && (p as Record<string, unknown>).subject).map(p => ((p as Record<string, unknown>).subject as { courseName: string }).courseName))).map((name, i) => (
                                                    <span key={i} className="text-[8px] font-black bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md uppercase py-1">{name}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </Card>
                        ))}
                    </div>

                    {/* Desktop Table View */}
                    <Card className="hidden md:block shadow-2xl border-0 bg-white rounded-[2.5rem] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs font-semibold text-center whitespace-nowrap">
                                <thead className="text-[10px] text-muted-foreground uppercase border-b border-border/10 tracking-[0.2em] bg-[#f8fafd]/50 font-black">
                                    <tr>
                                        <th className="px-8 py-6 text-left font-black text-foreground">Temporal Matrix</th>
                                        {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                                            <th key={h} className="px-6 py-6 font-black opacity-40">H{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {dailyRecords.map((day) => (
                                        <tr key={day.date} className="border-b border-border/5 hover:bg-[#f8fafd] transition-colors">
                                            <td className="px-8 py-8 text-left text-base font-black text-foreground">
                                                {new Date(day.date).toLocaleDateString("en-GB").replace(/\//g, "-")}
                                            </td>
                                            {day.periods.map((p: { status: string; subjectId: string; subject?: { courseName: string } } | null, idx: number) => {
                                                if (!p) return <td key={idx} className="px-6 py-8"></td>;
                                                const isP = p.status === "PRESENT";
                                                const isUnmarked = p.status === "UNMARKED";

                                                return (
                                                    <td key={idx} className="px-6 py-8">
                                                        <div className="flex flex-col items-center">
                                                            <span className="text-[10px] font-black opacity-40 mb-1 truncate max-w-[80px] uppercase text-foreground">{p.subject?.courseName || 'Class'}</span>
                                                            <span className={`text-sm font-black ${isP ? 'text-emerald-600' : isUnmarked ? 'text-slate-300' : 'text-red-600'}`}>
                                                                {isP ? 'P' : isUnmarked ? '-' : 'A'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
