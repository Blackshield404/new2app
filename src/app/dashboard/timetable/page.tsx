"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { format } from "date-fns";
import { CopyPlus, CalendarOff, Plus, Calendar as CalendarIcon, Ban, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addTimetablePeriod, getTimetableWithAttendance, deleteTimetablePeriod, getTimetable } from "@/lib/actions/timetable";
import { toggleSuspendClass, markAttendance } from "@/lib/actions/attendance";
import { toggleHoliday, isHoliday as checkIsHoliday } from "@/lib/actions/holiday";
import { Switch } from "@/components/ui/switch";
import { SwipeButton } from "@/components/ui/swipe-button";

export default function TimetablePage() {
    const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
        const d = new Date();
        const offset = d.getTimezoneOffset();
        return new Date(d.getTime() - (offset * 60 * 1000)).toISOString().split('T')[0];
    });

    const [dates, setDates] = useState<{ id: string, date: Date, dateStr: string, dayName: string, shortDay: string, dateNum: number, monthName: string, isToday: boolean }[]>([]);

    // Restored state variables
    const [periods, setPeriods] = useState<{ id: string, subject: { courseCode: string, courseName: string, id: string, isCombined?: boolean, subjectGroupId?: string | null }, room?: string, startTime: string, endTime: string, attendanceStatus: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [isMarkedHoliday, setIsMarkedHoliday] = useState(false);
    const [holidayLoading, setHolidayLoading] = useState(false);

    const [formData, setFormData] = useState({
        id: undefined as string | undefined,
        courseCode: "",
        courseName: "",
        room: "",
        startTime: "09:00",
        endTime: "10:00",
        isCombined: false,
        subjectGroupId: ""
    });

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_fullTimetable, setFullTimetable] = useState<{ subject: { courseCode: string }; dayOfWeek: string }[]>([]);

    const [userId, setUserId] = useState("");

    // Drag-to-Scroll Refs
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);
    const startX = useRef(0);
    const scrollLeft = useRef(0);

    // Derived state for the database (which stores "MONDAY", "TUESDAY", etc.)
    const activeDay = (() => {
        const [y, m, d] = selectedDateStr.split('-');
        const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
        return ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"][dateObj.getDay()];
    })();

    const loadTimetable = useCallback(async (uid: string, dateStr: string = selectedDateStr) => {
        setLoading(true);
        const result = await getTimetableWithAttendance(uid, dateStr);
        if (result.success) {
            setPeriods((result.periods || []).map(p => ({
                ...p,
                room: p.room ?? undefined
            })));
        }
        // Check holiday status for this date
        const holidayResult = await checkIsHoliday(uid, dateStr);
        setIsMarkedHoliday(holidayResult.success && holidayResult.isHoliday);
        setLoading(false);
    }, [selectedDateStr]);

    const loadFullTimetable = useCallback(async (uid: string) => {
        const result = await getTimetable(uid);
        if (result.success) {
            setFullTimetable(result.periods || []);
        }
    }, []);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const u = JSON.parse(storedUser);
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setUserId(u.id);
            loadFullTimetable(u.id);
        }
    }, [loadFullTimetable]);

    // Effect to regenerate sliding window whenever selectedDateStr drastically changes
    useEffect(() => {
        const generatedDates = [];
        const daysOfWeek = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
        const shortMonths = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

        const [sy, sm, sd] = selectedDateStr.split('-');
        const baseDate = new Date(Number(sy), Number(sm) - 1, Number(sd));
        baseDate.setDate(baseDate.getDate() - 15); // Start 15 days before selected

        const todayObj = new Date();
        const todayStr = new Date(todayObj.getTime() - (todayObj.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _semesterStart = new Date(2026, 0, 7);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _semesterEnd = new Date(2026, 4, 6);

        for (let i = 0; i <= 30; i++) {
            const d = new Date(baseDate);
            d.setDate(baseDate.getDate() + i);
            d.setHours(0, 0, 0, 0);

            // Format strictly as local YYYY-MM-DD
            const dStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
            const isToday = dStr === todayStr;

            generatedDates.push({
                id: d.toISOString(),
                date: d,
                dateStr: dStr,
                dayName: daysOfWeek[d.getDay()],
                shortDay: daysOfWeek[d.getDay()].substring(0, 3),
                dateNum: d.getDate(),
                monthName: shortMonths[d.getMonth()],
                isToday
            });
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDates(generatedDates);

        // Auto-scroll to center on the newly selected target date
        setTimeout(() => {
            if (scrollContainerRef.current) {
                const targetBtn = scrollContainerRef.current.querySelector(`[data-date="${selectedDateStr}"]`);
                if (targetBtn) {
                    const container = scrollContainerRef.current;
                    const scrollTarget = (targetBtn as HTMLElement).offsetLeft - (container.offsetWidth / 2) + ((targetBtn as HTMLElement).offsetWidth / 2);
                    container.scrollTo({ left: Math.max(0, scrollTarget), behavior: 'smooth' });
                }
            }
        }, 150);

        // Fetch timetable data for the actual selected date
        if (userId) {
            loadTimetable(userId, selectedDateStr);
        }
    }, [selectedDateStr, userId, loadTimetable]);

    // Drag Scrolling Handlers
    const handleMouseDown = (e: React.MouseEvent) => {
        if (!scrollContainerRef.current) return;
        isDragging.current = true;
        scrollContainerRef.current.style.cursor = "grabbing";
        scrollContainerRef.current.style.userSelect = "none";
        startX.current = e.pageX - scrollContainerRef.current.offsetLeft;
        scrollLeft.current = scrollContainerRef.current.scrollLeft;
    };

    const handleMouseLeave = () => {
        if (!scrollContainerRef.current) return;
        isDragging.current = false;
        scrollContainerRef.current.style.cursor = "grab";
        scrollContainerRef.current.style.removeProperty("user-select");
    };

    const handleMouseUp = () => {
        if (!scrollContainerRef.current) return;
        isDragging.current = false;
        scrollContainerRef.current.style.cursor = "grab";
        scrollContainerRef.current.style.removeProperty("user-select");
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging.current || !scrollContainerRef.current) return;
        e.preventDefault();
        const x = e.pageX - scrollContainerRef.current.offsetLeft;
        const walk = (x - startX.current) * 2; // scroll-fast multiplier
        scrollContainerRef.current.scrollLeft = scrollLeft.current - walk;
    };

    // Removed loadTimetable from here since it was hoisted

    async function handleAdd(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setAdding(true);

        const result = await addTimetablePeriod({
            userId,
            dayOfWeek: activeDay,
            ...formData,
            // If manual subjectGroupId is provided, use it.
            // Otherwise, if combined is ON, fallback to courseName for automatic grouping.
            subjectGroupId: formData.isCombined
                ? (formData.subjectGroupId?.trim().toUpperCase() || formData.courseName.trim().toUpperCase())
                : undefined
        });

        if (result.success) {
            setFormData({ id: undefined, courseCode: "", courseName: "", room: "", startTime: "09:00", endTime: "10:00", isCombined: false, subjectGroupId: "" });
            setIsEditorOpen(false);
            loadTimetable(userId, selectedDateStr);
        } else {
            setError(result.error as string);
        }
        setAdding(false);
    }

    function handleEdit(period: { id: string, subject: { courseCode: string, courseName: string, isCombined?: boolean, subjectGroupId?: string | null }, room?: string, startTime: string, endTime: string }) {
        // When editing, set the selected date to the period's date
        // In a real app, you'd need a full date for the period to set selectedDateStr accurately
        // For now, we'll just set the form data and rely on activeDay derived from selectedDateStr

        // If period had a full date, it would be:
        // setSelectedDateStr(period.date.toISOString().split('T')[0]); 

        setFormData({
            id: period.id,
            courseCode: period.subject.courseCode,
            courseName: period.subject.courseName,
            room: period.room || "",
            startTime: period.startTime,
            endTime: period.endTime,
            isCombined: period.subject.isCombined ?? false,
            subjectGroupId: period.subject.subjectGroupId || ""
        });
        setIsEditorOpen(true);
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    }

    async function handleDelete(id: string) {
        if (confirm("Are you sure you want to delete this period?")) {
            const result = await deleteTimetablePeriod(id);
            if (result.success) {
                setFormData({ id: undefined, courseCode: "", courseName: "", room: "", startTime: "09:00", endTime: "10:00", isCombined: false, subjectGroupId: "" });
                setIsEditorOpen(false);
                loadTimetable(userId, selectedDateStr);
            }
        }
    }

    async function handleSuspend(e: React.MouseEvent, p: { id: string, subject: { id: string }, attendanceStatus: string }) {
        e.stopPropagation();
        setLoading(true);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const _isCurrentlySuspended = p.attendanceStatus === "SUSPENDED";
        const result = await toggleSuspendClass({
            userId,
            subjectId: p.subject.id,
            periodId: p.id,
            date: selectedDateStr
        });
        if (result.success) {
            loadTimetable(userId, selectedDateStr);
        } else {
            setLoading(false);
            setError(result.error || "Failed to toggle suspension.");
        }
    }

    // Format 24h to 12h AM/PM for display
    function format12h(time24: string) {
        const [h, m] = time24.split(':');
        let hours = parseInt(h);
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        return `${hours}:${m} ${ampm}`;
    }

    async function handleSwipeStatusChange(p: { id: string, subject: { id: string } }, newStatus: "PRESENT" | "ABSENT" | "UNMARKED") {
        if (!userId) return;
        setLoading(true);
        const result = await markAttendance({
            userId,
            subjectId: p.subject.id,
            periodId: p.id,
            date: selectedDateStr,
            status: newStatus
        });
        if (result.success) {
            loadTimetable(userId, selectedDateStr);
        } else {
            setLoading(false);
            setError(result.error || "Failed to mark attendance.");
        }
    }

    // Periods are already filtered for the exact day in the backend `getTimetableWithAttendance`
    const periodsForActiveDay = periods;

    return (
        <div className="space-y-6 animate-in pb-20">

            {/* Header */}
            <div className="pb-4 border-b border-border/40">
                <div className="flex items-center justify-between">
                    <h2 className="text-3xl font-bold tracking-tight text-foreground">Timetable</h2>

                    {/* Native Calendar Picker Input disguised as a button replaced with Popover */}
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="secondary" className="flex items-center gap-2 px-3 h-9 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 border border-border/50 shadow-sm">
                                <CalendarIcon className="w-4 h-4 text-primary" />
                                <span className="text-sm font-semibold whitespace-nowrap hidden sm:block">
                                    {selectedDateStr ? format(new Date(selectedDateStr + 'T12:00:00Z'), "MMM d, yyyy") : "Jump to Date"}
                                </span>
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 z-50 rounded-xl border border-border/50 shadow-lg" align="end">
                            <Calendar
                                mode="single"
                                selected={selectedDateStr ? new Date(selectedDateStr + 'T12:00:00Z') : undefined}
                                fromDate={new Date(2026, 0, 7)}
                                toDate={new Date(2026, 4, 6)}
                                onSelect={(d) => {
                                    if (d) {
                                        // Format as local YYYY-MM-DD to avoid timezone shifting
                                        const dStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60 * 1000)).toISOString().split('T')[0];
                                        setSelectedDateStr(dStr);
                                    }
                                }}
                                initialFocus
                                className="bg-background text-foreground rounded-xl"
                            />
                        </PopoverContent>
                    </Popover>
                </div>

                {/* Date Scroller */}
                <div
                    ref={scrollContainerRef}
                    onMouseDown={handleMouseDown}
                    onMouseLeave={handleMouseLeave}
                    onMouseUp={handleMouseUp}
                    onMouseMove={handleMouseMove}
                    className="flex overflow-x-auto gap-3 mt-6 pb-2 hide-scrollbar cursor-grab active:cursor-grabbing"
                    style={{ WebkitOverflowScrolling: 'touch' }}
                >
                    {dates.map((d) => {
                        const isActive = selectedDateStr === d.dateStr;
                        return (
                            <div
                                key={d.id}
                                data-today={d.isToday}
                                data-date={d.dateStr}
                                onClick={() => setSelectedDateStr(d.dateStr)}
                                className={`flex flex-col items-center justify-center min-w-[65px] py-3 rounded-2xl cursor-pointer transition-colors duration-200 border select-none ${isActive ? 'bg-primary text-primary-foreground shadow-md border-primary scale-[1.02]'
                                    : d.isToday ? 'bg-secondary/50 text-foreground border-primary/30 ring-1 ring-primary/20'
                                        : 'bg-background/50 hover:bg-muted text-muted-foreground border-border/50'
                                    }`}
                            >
                                <span className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${!isActive && d.isToday ? 'text-primary' : ''}`}>{d.monthName}</span>
                                <span className={`text-2xl font-semibold mb-1 ${!isActive && d.isToday ? 'text-foreground' : ''}`}>{d.dateNum}</span>
                                <span className={`text-[11px] font-bold uppercase tracking-wider ${!isActive && d.isToday ? 'text-primary' : ''}`}>{d.shortDay}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Events List */}
            <div className="mt-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                    <div className="flex items-center gap-3">
                        <h3 className="text-xl font-bold text-foreground tracking-tight">{format(new Date(selectedDateStr + 'T12:00:00Z'), "EEEE")}&apos;s Schedule</h3>
                        <span className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                            {periodsForActiveDay.length} Classes
                        </span>
                        {isMarkedHoliday && (
                            <span className="text-sm font-bold text-amber-600 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-400 px-3 py-1 rounded-full border border-amber-300 dark:border-amber-700">
                                Holiday
                            </span>
                        )}
                        {activeDay === 'SUNDAY' ? (
                            <span className="text-sm font-bold text-primary bg-primary/10 px-4 py-1.5 rounded-full border border-primary/20">
                                Sunday Holiday
                            </span>
                        ) : (
                            <div className="flex items-center gap-2">
                                {!isEditorOpen && !isMarkedHoliday && (
                                    <Button size="sm" onClick={() => {
                                        setFormData({ id: undefined, courseCode: "", courseName: "", room: "", startTime: "09:00", endTime: "10:00", isCombined: false, subjectGroupId: "" });
                                        setIsEditorOpen(true);
                                        setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 100);
                                    }} className="rounded-full gap-1">
                                        <Plus className="w-4 h-4" /> Add Class
                                    </Button>
                                )}
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full">
                                            <MoreVertical className="w-4 h-4" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-48 p-1" align="end">
                                        <button
                                            disabled={holidayLoading}
                                            onClick={async () => {
                                                setHolidayLoading(true);
                                                const result = await toggleHoliday({ userId, dateStr: selectedDateStr });
                                                if (result.success) {
                                                    setIsMarkedHoliday(result.isHoliday ?? false);
                                                    // Always reload timetable to refresh class cards
                                                    await loadTimetable(userId, selectedDateStr);
                                                }
                                                setHolidayLoading(false);
                                                // Close the popover by blurring active element
                                                (document.activeElement as HTMLElement)?.blur();
                                            }}
                                            className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-secondary transition-colors flex items-center gap-2"
                                        >
                                            <Ban className="w-4 h-4" />
                                            {holidayLoading ? 'Updating...' : isMarkedHoliday ? 'Unmark Holiday' : 'Mark Holiday'}
                                        </button>
                                    </PopoverContent>
                                </Popover>
                            </div>
                        )}
                    </div>

                    {/* Attendance Status Legend */}
                    <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider bg-secondary/50 px-4 py-2 rounded-full border border-border/50">
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-green-500"></div> Present</div>
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-500"></div> Absent</div>
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-gray-500"></div> Unmarked</div>
                        <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-black dark:bg-white"></div> Suspended</div>
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map(i => <div key={i} className="h-28 bg-muted rounded-2xl animate-pulse glass-card"></div>)}
                    </div>
                ) : (() => {
                    const d = new Date(selectedDateStr + 'T12:00:00Z');
                    const semesterStart = new Date("2026-01-07T00:00:00Z");
                    const semesterEnd = new Date("2026-05-06T23:59:59Z");
                    const isOutOfSemester = d < semesterStart || d > semesterEnd;

                    if (isOutOfSemester) {
                        return (
                            <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-destructive/30 rounded-3xl bg-destructive/5 shadow-inner">
                                <Ban className="w-12 h-12 mb-4 text-destructive opacity-50" />
                                <p className="font-bold text-destructive text-lg">Out of Semester</p>
                                <p className="text-sm text-destructive/70 mt-1 max-w-xs">Attendance tracking and scheduling are only available between Jan 7 and May 6.</p>
                            </div>
                        );
                    }

                    // Holiday: classes will render normally below but with suspended styling

                    if (periodsForActiveDay.length === 0) {
                        return (
                            <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-border/60 rounded-3xl bg-background/50">
                                <CalendarOff className="w-12 h-12 mb-4 text-muted-foreground opacity-50" />
                                <p className="font-semibold text-foreground">No events scheduled</p>
                                <p className="text-sm text-muted-foreground mt-1">Enjoy your free day!</p>
                            </div>
                        );
                    }

                    return (
                        <div className="space-y-4">
                            {periodsForActiveDay.map((p, idx) => {
                                // Determine styles based on attendanceStatus
                                let statusClasses = "bg-card border-border/60 text-foreground";
                                let iconBgClasses = "bg-primary/10 text-primary border-primary/20";

                                if (p.attendanceStatus === "PRESENT") {
                                    statusClasses = "bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400";
                                    iconBgClasses = "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30";
                                } else if (p.attendanceStatus === "ABSENT") {
                                    statusClasses = "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400";
                                    iconBgClasses = "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30";
                                } else if (p.attendanceStatus === "UNMARKED") {
                                    statusClasses = "bg-gray-500/10 border-gray-500/30 text-gray-700 dark:text-gray-400";
                                    iconBgClasses = "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30";
                                }

                                const isSuspended = p.attendanceStatus === "SUSPENDED" || isMarkedHoliday;
                                if (isSuspended) {
                                    statusClasses = "bg-card border-border/60 text-foreground relative overflow-hidden text-muted-foreground";
                                    iconBgClasses = "bg-primary/5 text-muted-foreground border-primary/10 opacity-50";
                                }

                                return (
                                    <div className="relative group rounded-2xl overflow-hidden flex flex-col shadow-sm border" key={p.id}>
                                        {/* Main Card Content */}
                                        <div
                                            onClick={() => !isSuspended && handleEdit(p)}
                                            className={`relative flex flex-col sm:flex-row sm:items-center gap-4 p-5 transition-all ${!isSuspended ? 'cursor-pointer hover:bg-foreground/5' : ''} ${statusClasses} border-b-0`}
                                        >
                                            <div className="flex items-center gap-4 sm:w-[15%]">
                                                <div className="relative shrink-0 hidden sm:block">
                                                    <div className={`w-12 h-12 rounded-full border flex items-center justify-center font-bold shadow-sm ${iconBgClasses}`}>
                                                        {p.subject.courseName.charAt(0).toUpperCase()}
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
                                                    <div className="text-sm font-bold opacity-90">
                                                        {p.subject.courseCode}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="hidden sm:block w-px h-12 bg-current opacity-20"></div>

                                            <div className="flex-1 min-w-0 pr-8">
                                                <div className="flex items-center justify-between gap-2 mb-1">
                                                    <div className="flex items-center gap-2 overflow-hidden flex-1">
                                                        <h4 className="font-bold text-base truncate transition-colors">
                                                            {p.subject.courseName}
                                                        </h4>
                                                        {p.subject.isCombined && (
                                                            <span className="text-[9px] font-black uppercase tracking-tighter bg-primary/20 text-primary px-1.5 py-0.5 rounded border border-primary/30 shrink-0">
                                                                Combined
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-xs font-bold whitespace-nowrap bg-foreground/10 px-2 py-0.5 rounded-md opacity-80">Hour {idx + 1}</span>
                                                </div>

                                                <div className="flex items-center gap-3 mb-2 opacity-80">
                                                    <div className="flex items-center gap-1.5 text-xs font-medium">
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                        {format12h(p.startTime)} - {format12h(p.endTime)}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
                                                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                                    {p.room || 'TBD'}
                                                </div>
                                            </div>

                                            <div className="absolute right-5 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-100 transition-opacity z-20">
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={(e) => handleSuspend(e, p)}
                                                    title={isSuspended ? "Unsuspend Class" : "Suspend Class"}
                                                    className={`h-8 w-8 p-0 rounded-full transition-colors ${isSuspended ? 'bg-primary text-primary-foreground hover:bg-primary/80 shadow-md' : 'bg-background hover:bg-destructive/10 text-muted-foreground hover:text-destructive border shadow-sm sm:opacity-0 group-hover:opacity-100'}`}
                                                >
                                                    <Ban className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>

                                        {!isSuspended && (
                                            <div
                                                className={`px-5 py-4 bg-slate-50/80 border-t border-border/10 flex w-full items-center gap-3`}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <SwipeButton
                                                    statusState={p.attendanceStatus as "PRESENT" | "ABSENT" | "UNMARKED"}
                                                    onConfirm={(newStatus) => handleSwipeStatusChange(p, newStatus)}
                                                    disabled={loading}
                                                />
                                            </div>
                                        )}

                                        {isSuspended && (
                                            <div className={`absolute inset-0 z-10 rounded-2xl ${isMarkedHoliday ? 'bg-amber-900/40 dark:bg-amber-950/60' : 'bg-black/40 dark:bg-black/60'} backdrop-blur-[2px] flex items-center justify-center transition-all duration-300`}>
                                                <div className={`px-4 py-2 rounded-full font-bold text-sm shadow-xl flex items-center gap-2 border ${isMarkedHoliday ? 'bg-amber-50/95 dark:bg-amber-900/90 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700' : 'bg-background/90 text-foreground border-border/50'}`}>
                                                    <Ban className={`w-4 h-4 ${isMarkedHoliday ? 'text-amber-600 dark:text-amber-400' : 'text-destructive'}`} />
                                                    {isMarkedHoliday ? 'Holiday' : 'Class Suspended'}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    );
                })()}
            </div>



            {/* Editor Block (Conditionally shown if adding or editing) */}
            {isEditorOpen && (
                <div className="mt-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                    <Card className="glass-card shadow-sm border-border">
                        <CardHeader className="pb-4 border-b border-border/40 bg-muted/20">
                            <CardTitle className="text-lg flex justify-between items-center text-foreground">
                                <div className="flex items-center gap-2">
                                    <CopyPlus className="w-5 h-5 text-primary" />
                                    {formData.id ? "Edit Class Period" : "Add New Class"}
                                </div>
                                {formData.id && (
                                    <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 font-semibold" onClick={() => handleDelete(formData.id!)}>
                                        Delete
                                    </Button>
                                )}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                            <form onSubmit={handleAdd} className="space-y-5">
                                {error && <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg border border-destructive/20 text-center">{error}</div>}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Course Code</Label>
                                        <Input required placeholder="Ex: CSE2506" value={formData.courseCode} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, courseCode: e.target.value.toUpperCase() })} className="bg-background/50 h-10 font-mono text-sm" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Course Name</Label>
                                        <Input required placeholder="Ex: Mobile App Dev" value={formData.courseName} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, courseName: e.target.value })} className="bg-background/50 h-10 text-sm" />
                                    </div>
                                </div>

                                <div className="p-4 bg-muted/20 border border-border/50 rounded-xl space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="space-y-0.5">
                                            <Label className="text-sm font-semibold text-foreground">Combine Attendance</Label>
                                            <p className="text-xs text-muted-foreground">Merge attendance calculation for this class with other theory/lab classes.</p>
                                        </div>
                                        <Switch
                                            checked={formData.isCombined}
                                            onCheckedChange={(checked) => setFormData({ ...formData, isCombined: checked })}
                                        />
                                    </div>

                                    {formData.isCombined && (
                                        <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300 pt-2 border-t border-border/40">
                                            <Label className="text-xs font-black text-muted-foreground uppercase tracking-widest">Course code you want to combine attendance with this course</Label>
                                            <Input
                                                placeholder="Ex: CSE3427 or CSE3427_P"
                                                value={formData.subjectGroupId || ""}
                                                onChange={(e) => setFormData({ ...formData, subjectGroupId: e.target.value.toUpperCase() })}
                                                className="bg-background h-10 font-bold border-primary/20 focus:border-primary/40 focus:ring-primary/10 transition-all text-sm"
                                            />
                                            <p className="text-[10px] text-muted-foreground font-medium italic">
                                                Attendance for both courses will be combined and shown in one attendance in course-wise attendance.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Start Time</Label>
                                        <Input required type="time" value={formData.startTime} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, startTime: e.target.value })} className="bg-background/50 h-10" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">End Time</Label>
                                        <Input required type="time" value={formData.endTime} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, endTime: e.target.value })} className="bg-background/50 h-10" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Venue / Room</Label>
                                        <Input placeholder="Ex: LIVL03" value={formData.room} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, room: e.target.value.toUpperCase() })} className="bg-background/50 h-10 font-mono text-sm" />
                                    </div>
                                </div>

                                <div className="flex gap-3 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-1/3"
                                        onClick={() => {
                                            setFormData({ id: undefined, courseCode: "", courseName: "", room: "", startTime: "09:00", endTime: "10:00", isCombined: false, subjectGroupId: "" });
                                            setIsEditorOpen(false);
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" className="w-2/3 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-md" disabled={adding}>
                                        {adding ? "Saving..." : formData.id ? "Save Changes" : "Save Class"}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
