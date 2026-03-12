"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function BunkCalculatorPage() {
    const [manualTotal, setManualTotal] = useState<number | "">("");
    const [manualAttended, setManualAttended] = useState<number | "">("");
    const [manualTarget, setManualTarget] = useState<number>(75);

    function calculateBunks(total: number, attended: number, targetStr: number) {
        if (total === 0) return { status: 'EMPTY', message: 'No classes attended yet. Start marking attendance.' };

        const target = targetStr / 100;
        const currentPercentage = attended / total;

        if (currentPercentage >= target) {
            // Safe to bunk
            const maxBunks = Math.floor((attended - (target * total)) / target);
            return {
                status: 'SAFE',
                bunks: maxBunks,
                message: `You can safely bunk ${maxBunks} classes and still maintain ${targetStr}% attendance.`
            };
        } else {
            // Need to attend
            const requiredClasses = Math.ceil(((target * total) - attended) / (1 - target));
            return {
                status: 'DANGER',
                attend: requiredClasses,
                message: `You must attend ${requiredClasses} consecutive classes to reach ${targetStr}% attendance.`
            };
        }
    }

    const manualResult = calculateBunks(
        typeof manualTotal === "number" ? manualTotal : 0,
        typeof manualAttended === "number" ? manualAttended : 0,
        manualTarget
    );

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom duration-500">
            <div className="flex flex-col gap-2 px-1">
                <h2 className="text-3xl font-black tracking-tight text-foreground leading-tight">Bunk Calculator</h2>
                <p className="text-muted-foreground/60 text-sm font-medium">Coordinate your temporal presence requirements.</p>
            </div>

            <Card className="border-0 shadow-2xl bg-white rounded-[2.5rem] mt-4 overflow-hidden">
                <CardContent className="p-6 sm:p-10 space-y-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="flex flex-col w-full h-full justify-center bg-slate-50/50 p-5 rounded-3xl border border-slate-100 group transition-all focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:bg-white focus-within:border-indigo-500/20">
                            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 opacity-60">Total Conducted</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="e.g. 40"
                                value={manualTotal}
                                onChange={(e) => setManualTotal(e.target.value === "" ? "" : Number(e.target.value))}
                                className="text-xl font-black bg-transparent outline-none border-none p-0 focus:ring-0 text-foreground placeholder:text-slate-200"
                            />
                        </div>
                        <div className="flex flex-col w-full h-full justify-center bg-slate-50/50 p-5 rounded-3xl border border-slate-100 group transition-all focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:bg-white focus-within:border-emerald-500/20">
                            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 opacity-60">Classes Attended</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="e.g. 30"
                                value={manualAttended}
                                onChange={(e) => setManualAttended(e.target.value === "" ? "" : Number(e.target.value))}
                                className="text-xl font-black bg-transparent outline-none border-none p-0 focus:ring-0 text-foreground placeholder:text-slate-200"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col w-full h-full justify-center bg-slate-50/50 p-5 rounded-3xl border border-slate-100 transition-all focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:bg-white">
                        <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-2 opacity-60">Target Benchmark</label>
                        <select
                            value={manualTarget}
                            onChange={(e) => setManualTarget(Number(e.target.value) || 75)}
                            className="w-full bg-transparent outline-none border-none p-0 focus:ring-0 text-lg font-black text-indigo-600 appearance-none cursor-pointer"
                        >
                            <option value={70}>70% Efficiency</option>
                            <option value={75}>75% Standard (Goal)</option>
                            <option value={80}>80% Professional</option>
                            <option value={85}>85% Elite</option>
                            <option value={90}>90% Pure Presence</option>
                        </select>
                    </div>

                    {manualTotal !== "" && manualAttended !== "" && manualAttended > manualTotal && (
                        <div className="p-5 rounded-2xl bg-red-50 border border-red-500/10 text-red-600 text-[10px] font-black uppercase tracking-widest text-center animate-in zoom-in duration-300">
                            Temporal Paradox: Attended hours cannot exceed conducted hours.
                        </div>
                    )}

                    {manualTotal !== "" && manualAttended !== "" && manualAttended <= manualTotal && (
                        <div className={`mt-4 rounded-[2rem] border-0 shadow-xl transition-all duration-500 overflow-hidden ${manualResult.status === 'SAFE'
                            ? 'bg-emerald-500 text-white'
                            : manualResult.status === 'DANGER'
                                ? 'bg-red-500 text-white'
                                : 'bg-slate-900 text-slate-400'
                            }`}>
                            <div className="p-8 flex flex-col items-center text-center space-y-6">
                                <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-md shadow-inner">
                                    {manualResult.status === 'SAFE' && <CheckCircle2 className="w-10 h-10 text-white" />}
                                    {manualResult.status === 'DANGER' && <AlertTriangle className="w-10 h-10 text-white" />}
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-2xl font-black tracking-tight leading-none uppercase">
                                        {manualResult.status === 'SAFE' ? 'Vortex Safe' : manualResult.status === 'DANGER' ? 'Temporal Grid Failure' : 'Empty State'}
                                    </h3>
                                    <p className="text-sm font-bold opacity-80 max-w-[240px] leading-relaxed">
                                        {manualResult.message}
                                    </p>
                                </div>

                                <div className="pt-2">
                                    <div className="px-6 py-2 bg-black/10 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                                        Recalculated System Response
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
