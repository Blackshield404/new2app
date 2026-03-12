"use client";

import { useEffect, useState, useCallback } from "react";
import { format, addMinutes } from "date-fns";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Sparkles, CheckCircle2 } from "lucide-react";

export function AttendancePopupManager() {
    const [activePopup, setActivePopup] = useState<{
        id: string;
        courseName: string;
        courseCode: string;
        endTime: string;
    } | null>(null);
    const [markedAs, setMarkedAs] = useState<string | null>(null);

    const triggerDemo = useCallback(() => {
        setMarkedAs(null);
        setActivePopup({
            id: "demo-" + Math.random().toString(36).substr(2, 9),
            courseName: "AI Deep Learning",
            courseCode: "CIT2504",
            endTime: format(addMinutes(new Date(), 15), "HH:mm")
        });
    }, []);

    const handleMark = (status: string) => {
        setMarkedAs(status === "PRESENT" ? "Present" : "Absent");
        setTimeout(() => {
            setActivePopup(null);
            setMarkedAs(null);
        }, 2200);
    };

    useEffect(() => {
        const handleDemoTrigger = () => triggerDemo();
        window.addEventListener("trigger-attendance-demo", handleDemoTrigger);

        const demoTimeout = setTimeout(() => {
            const hasSeenDemo = sessionStorage.getItem("hasSeenDemoV4");
            if (!hasSeenDemo) {
                triggerDemo();
                sessionStorage.setItem("hasSeenDemoV4", "true");
            }
        }, 8000);

        return () => {
            window.removeEventListener("trigger-attendance-demo", handleDemoTrigger);
            clearTimeout(demoTimeout);
        };
    }, [triggerDemo]);

    if (!activePopup) return null;

    return (
        <div className="fixed bottom-10 right-10 z-[100] animate-in slide-in-from-bottom-10 fade-in duration-1000">
            <div className="relative group">
                {/* Glow Backdrop */}
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 via-blue-500 to-indigo-600 rounded-[2rem] blur opacity-25 group-hover:opacity-40 transition duration-1000"></div>

                <Card className="relative w-80 md:w-[380px] bg-[#0f172a]/95 backdrop-blur-2xl border-white/10 shadow-2xl rounded-[1.8rem] overflow-hidden">
                    {/* Top Accent Line */}
                    <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />

                    <div className="p-8">
                        {markedAs ? (
                            <div className="flex flex-col items-center justify-center py-4 text-center animate-in zoom-in-90 duration-500">
                                <div className="relative mb-6">
                                    <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full animate-pulse" />
                                    <div className="relative w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-center">
                                        <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                                    </div>
                                </div>
                                <h4 className="text-xl font-black text-white tracking-tight mb-2">Protocol Logged</h4>
                                <p className="text-xs font-semibold uppercase tracking-widest text-[#94a3b8] opacity-60">
                                    Status: <span className={markedAs === 'Present' ? 'text-emerald-400' : 'text-red-400'}>{markedAs}</span>
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center justify-center">
                                            <Bell className="w-5 h-5 text-purple-400 animate-ring" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-400/80">Active Window</p>
                                            <h4 className="text-sm font-black text-white tracking-wide">Logging Protocol</h4>
                                        </div>
                                    </div>
                                    <Sparkles className="w-4 h-4 text-white/20 animate-pulse" />
                                </div>

                                <div className="space-y-2 mb-8">
                                    <h3 className="text-lg font-black text-white leading-tight">
                                        {activePopup.courseName}
                                    </h3>
                                    <p className="text-xs text-[#94a3b8] font-medium leading-relaxed">
                                        Class session has concluded. Verify attendance status to maintain platform compliance.
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <Button
                                        onClick={() => handleMark("PRESENT")}
                                        className="relative group/btn h-12 bg-[#1e293b] hover:bg-[#1e293b] border border-white/5 rounded-2xl transition-all duration-300 overflow-hidden"
                                    >
                                        <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                                        <span className="relative z-10 text-[10px] font-black uppercase tracking-widest text-emerald-400 group-hover/btn:text-emerald-300 transition-colors">
                                            Mark Present
                                        </span>
                                    </Button>

                                    <Button
                                        onClick={() => handleMark("ABSENT")}
                                        className="relative group/btn h-12 bg-[#1e293b] hover:bg-[#1e293b] border border-white/5 rounded-2xl transition-all duration-300 overflow-hidden"
                                    >
                                        <div className="absolute inset-0 bg-red-500/5 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                                        <span className="relative z-10 text-[10px] font-black uppercase tracking-widest text-red-400 group-hover/btn:text-red-300 transition-colors">
                                            Mark Absent
                                        </span>
                                    </Button>
                                </div>

                                <button
                                    onClick={() => setActivePopup(null)}
                                    className="w-full mt-6 text-[9px] font-black uppercase tracking-[0.3em] text-[#475569] hover:text-white transition-colors duration-300"
                                >
                                    Dismiss Request
                                </button>
                            </>
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
}
