"use client";

import { useState } from "react";
import { Shield, Clock, Smartphone, CheckCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/components/notifications/NotificationProvider";

export default function NotificationSettings() {
    const { permission, requestPermission, sendTestNotification } = useNotifications();
    const [reminderTiming, setReminderTiming] = useState("10");
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = () => {
        setIsSaving(true);
        setTimeout(() => {
            setIsSaving(false);
            alert("Settings saved successfully!");
        }, 800);
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-black text-foreground tracking-tight">Notification Protocol</h1>
                <p className="text-muted-foreground font-medium">Configure how the platform communicates critical updates.</p>
            </div>

            <div className="grid gap-6">
                {/* Permission Card */}
                <Card className="p-8 bg-white border-border/50 shadow-sm rounded-3xl overflow-hidden relative group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full -mr-16 -mt-16 blur-3xl transition-colors group-hover:bg-purple-500/10" />

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                        <div className="flex items-start gap-5">
                            <div className={`p-4 rounded-2xl ${permission === 'granted' ? 'bg-emerald-50 text-emerald-600' : 'bg-purple-50 text-purple-600'}`}>
                                <Shield className="w-6 h-6" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="text-xl font-black text-foreground tracking-tight">System Authority</h3>
                                <p className="text-sm text-muted-foreground font-medium max-w-md">
                                    Status: <span className={`font-bold ${permission === 'granted' ? 'text-emerald-500' : 'text-purple-500'}`}>{permission.toUpperCase()}</span>
                                </p>
                                <p className="text-xs text-muted-foreground/60 leading-relaxed mt-2">
                                    Native push notifications require system-level authorization to operate in the background.
                                </p>
                            </div>
                        </div>

                        {permission !== 'granted' ? (
                            <Button
                                onClick={requestPermission}
                                className="bg-purple-600 hover:bg-purple-700 text-white font-black rounded-2xl h-12 px-8 shadow-lg shadow-purple-100 transition-all active:scale-95"
                            >
                                Grant Permission
                            </Button>
                        ) : (
                            <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 px-4 py-2 rounded-xl">
                                <CheckCircle className="w-4 h-4" /> Authorized
                            </div>
                        )}
                    </div>
                </Card>

                <div className="grid md:grid-cols-2 gap-6">
                    {/* Reminder Timing */}
                    <Card className="p-8 bg-white border-border/50 shadow-sm rounded-3xl space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                                <Clock className="w-5 h-5" />
                            </div>
                            <h3 className="font-black text-lg tracking-tight">Reminder Latency</h3>
                        </div>

                        <div className="space-y-4">
                            <p className="text-sm text-muted-foreground font-medium">When should we notify you before a class concludes?</p>
                            <div className="grid grid-cols-3 gap-3">
                                {["5", "10", "15"].map((time) => (
                                    <button
                                        key={time}
                                        onClick={() => setReminderTiming(time)}
                                        className={`py-3 px-4 rounded-xl text-xs font-black transition-all ${reminderTiming === time
                                            ? "bg-[#1e293b] text-white shadow-xl shadow-slate-200"
                                            : "bg-secondary/50 text-muted-foreground hover:bg-secondary"
                                            }`}
                                    >
                                        {time} MIN
                                    </button>
                                ))}
                            </div>
                        </div>
                    </Card>

                    {/* Test System */}
                    <Card className="p-8 bg-white border-border/50 shadow-sm rounded-3xl space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                                <Smartphone className="w-5 h-5" />
                            </div>
                            <h3 className="font-black text-lg tracking-tight">Hardware Integration</h3>
                        </div>

                        <div className="space-y-4">
                            <p className="text-sm text-muted-foreground font-medium">Verify that the device communication channel is operational.</p>
                            <Button
                                onClick={sendTestNotification}
                                variant="outline"
                                className="w-full rounded-2xl border-amber-200 text-amber-700 font-black h-12 hover:bg-amber-50"
                            >
                                Dispatch Test Protocol
                            </Button>
                        </div>
                    </Card>
                </div>

                <div className="flex justify-end pt-4">
                    <Button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="bg-[#1e293b] hover:bg-[#0f172a] text-white font-black rounded-2xl h-14 px-12 shadow-2xl transition-all active:scale-95"
                    >
                        {isSaving ? "Syncing..." : "Commit Settings"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
