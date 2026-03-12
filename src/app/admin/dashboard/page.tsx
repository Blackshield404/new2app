"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Users, AlertTriangle, Activity, Settings, LogOut } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminDashboard() {
    const router = useRouter();
    const [data, setData] = useState<{
        students: { id: string, fullName: string, rollNumber: string, overallPercentage: number, totalHours: number, attendedHours: number }[],
        metrics: { totalStudents: number, studentsAtRisk: number, studentsDanger: number, threshold: number }
    } | null>(null);
    const [loading, setLoading] = useState(true);
    const [newThreshold, setNewThreshold] = useState("");
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        const userStr = localStorage.getItem("user");
        if (!userStr) {
            router.push("/login");
            return;
        }
        const userRole = JSON.parse(userStr).role;
        if (userRole !== "ADMIN") {
            router.push("/dashboard");
            return;
        }

        // In a real app fetch the live data
        // For demo purposes simulating backend load
        setTimeout(() => {
            setData({
                students: [
                    { id: '1', fullName: 'Alice Johnson', rollNumber: 'CS24001', overallPercentage: 88.5, totalHours: 40, attendedHours: 35 },
                    { id: '2', fullName: 'Bob Smith', rollNumber: 'CS24002', overallPercentage: 72.0, totalHours: 40, attendedHours: 28 },
                    { id: '3', fullName: 'Charlie Davis', rollNumber: 'CS24003', overallPercentage: 65.0, totalHours: 40, attendedHours: 26 },
                    { id: '4', fullName: 'Diana Prince', rollNumber: 'CS24004', overallPercentage: 95.0, totalHours: 40, attendedHours: 38 },
                ],
                metrics: {
                    totalStudents: 4,
                    studentsAtRisk: 1, // < 75%
                    studentsDanger: 1,  // < 70%
                    threshold: 75.0
                }
            });
            setNewThreshold("75");
            setLoading(false);
        }, 800);
    }, [router]);

    async function handleSetThreshold() {
        setUpdating(true);
        // Simulate Server Action 
        setTimeout(() => {
            setData((prev) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    metrics: {
                        ...prev.metrics,
                        threshold: parseFloat(newThreshold)
                    }
                };
            });
            setUpdating(false);
            alert(`Minimum attendance threshold updated to ${newThreshold}%`);
        }, 1000);
    }

    if (loading) return <div className="min-h-screen bg-background p-8 flex items-center justify-center animate-pulse"><div className="text-xl font-bold bg-primary/20 text-primary px-8 py-3 rounded-full">Loading Admin Console...</div></div>;

    return (
        <div className="min-h-screen bg-background flex flex-col">
            {/* Admin Header */}
            <header className="glass-panel sticky top-0 z-30 h-16 flex items-center justify-between px-4 md:px-8 border-b border-border">
                <div className="flex items-center gap-3">
                    <div className="bg-destructive/10 p-2 rounded-lg">
                        <ShieldAlert className="w-5 h-5 text-destructive" />
                    </div>
                    <h1 className="font-bold text-lg text-foreground tracking-tight">Admin Console</h1>
                </div>
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-secondary" onClick={() => { localStorage.removeItem("user"); router.push("/login"); }}>
                    <LogOut className="w-4 h-4 mr-2" /> Logout
                </Button>
            </header>

            <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full space-y-8 animate-in delay-100">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-foreground">Overview</h2>
                    <p className="text-muted-foreground mt-1 text-lg">Global monitoring and configuration.</p>
                </div>

                {/* Stats Row */}
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="glass-card flex flex-col justify-between">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Total Students</CardTitle>
                            <Users className="h-4 w-4 text-primary" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-bold text-foreground">{data?.metrics?.totalStudents}</div>
                        </CardContent>
                    </Card>

                    <Card className="glass-card flex flex-col justify-between">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Currently At Risk</CardTitle>
                            <AlertTriangle className="h-4 w-4 text-warning" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-bold text-warning">{data?.metrics?.studentsAtRisk}</div>
                        </CardContent>
                    </Card>

                    <Card className="glass-card flex flex-col justify-between border-b-4 border-b-destructive/50">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Critical Status</CardTitle>
                            <ShieldAlert className="h-4 w-4 text-destructive" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-4xl font-bold text-destructive">{data?.metrics?.studentsDanger}</div>
                        </CardContent>
                    </Card>

                    {/* Threshold Configuration Card */}
                    <Card className="glass-card flex flex-col justify-between bg-secondary/50">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Min. Threshold</CardTitle>
                            <Settings className="h-4 w-4 text-primary" />
                        </CardHeader>
                        <CardContent className="flex flex-col gap-2">
                            <div className="flex gap-2 items-center">
                                <Input
                                    type="number"
                                    value={newThreshold}
                                    onChange={(e) => setNewThreshold(e.target.value)}
                                    className="h-10 text-lg font-bold w-20 text-center"
                                />
                                <span className="font-bold text-lg text-muted-foreground">%</span>
                            </div>
                            <Button size="sm" onClick={handleSetThreshold} disabled={updating || !newThreshold} className="w-full text-xs">
                                {updating ? "Saving..." : "Update Global Target"}
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* Student List */}
                <Card className="glass-card">
                    <CardHeader className="pb-4 border-b border-border/50 flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-xl">Student Monitoring</CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">Real-time attendance registry</p>
                        </div>
                        <Activity className="w-5 h-5 text-primary" />
                    </CardHeader>
                    <CardContent className="pt-0 p-0 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-border/50">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Student Name</th>
                                    <th className="px-6 py-4 font-semibold">Roll No</th>
                                    <th className="px-6 py-4 font-semibold shrink-0">Overall %</th>
                                    <th className="px-6 py-4 font-semibold">Attended / Total</th>
                                    <th className="px-6 py-4 font-semibold text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data?.students.map((student) => {
                                    const metricsThreshold = data?.metrics?.threshold ?? 75;
                                    const isDanger = student.overallPercentage < (metricsThreshold - 5);
                                    const isWarning = student.overallPercentage >= (metricsThreshold - 5) && student.overallPercentage < metricsThreshold;

                                    return (
                                        <tr key={student.id} className={`border-b border-border/50 last:border-0 hover:bg-secondary/30 transition-colors ${isDanger ? 'bg-destructive/5' : ''}`}>
                                            <td className="px-6 py-4 font-semibold text-foreground">{student.fullName}</td>
                                            <td className="px-6 py-4 text-muted-foreground font-mono">{student.rollNumber}</td>
                                            <td className={`px-6 py-4 font-bold text-lg ${isDanger ? 'text-destructive' : isWarning ? 'text-warning' : 'text-success'}`}>
                                                {student.overallPercentage.toFixed(1)}%
                                            </td>
                                            <td className="px-6 py-4 text-muted-foreground">{student.attendedHours} <span className="text-xs">/ {student.totalHours}</span></td>
                                            <td className="px-6 py-4 text-right">
                                                {isDanger ? (
                                                    <span className="bg-destructive/10 text-destructive text-xs font-bold px-3 py-1 rounded-full border border-destructive/20 inline-flex items-center gap-1">
                                                        <AlertTriangle className="w-3 h-3" /> Critical
                                                    </span>
                                                ) : isWarning ? (
                                                    <span className="bg-warning/10 text-warning text-xs font-bold px-3 py-1 rounded-full border border-warning/20">
                                                        Risk
                                                    </span>
                                                ) : (
                                                    <span className="bg-success/10 text-success text-xs font-bold px-3 py-1 rounded-full border border-success/20">
                                                        Safe
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
