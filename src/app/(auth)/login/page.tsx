"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loginUser } from "@/lib/actions/login";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { User, ShieldAlert } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isAdmin, setIsAdmin] = useState(false);

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setError(null);

        const formData = new FormData(event.currentTarget);
        formData.append("isAdmin", isAdmin.toString());

        const result = await loginUser(formData);

        if (!result.success) {
            setError(result.error as string);
            setLoading(false);
            return;
        }

        // Success -> dashboard
        localStorage.setItem("user", JSON.stringify(result.user));

        if (result.user?.role === "ADMIN") {
            router.push("/admin/dashboard");
        } else {
            router.push("/dashboard");
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-background selection:bg-primary/20">
            <div className="w-full max-w-md animate-in">
                <Card className="glass-card">
                    <CardHeader className="text-center pb-2">
                        <div className="mx-auto bg-primary/10 p-4 rounded-full w-16 h-16 flex items-center justify-center mb-4">
                            {isAdmin ? <ShieldAlert className="w-8 h-8 text-primary" /> : <User className="w-8 h-8 text-primary" />}
                        </div>
                        <CardTitle className="text-3xl font-bold tracking-tight text-primary">
                            {isAdmin ? "Admin Login" : "Student Login"}
                        </CardTitle>
                        <CardDescription>
                            {isAdmin ? "Access dashboard and analytics" : "Track attendance & timetables"}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={onSubmit} className="space-y-4">
                            {error && (
                                <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-xl text-center font-medium animate-in">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-1">
                                <Label htmlFor="rollNumber">{isAdmin ? "Admin ID / Roll Number" : "Roll Number"}</Label>
                                <Input id="rollNumber" name="rollNumber" required placeholder={isAdmin ? "ADMIN-001" : "CS24001"} />
                            </div>

                            <div className="space-y-1 pb-2">
                                <Label htmlFor="password">Password</Label>
                                <Input id="password" name="password" type="password" required placeholder="••••••••" />
                                <div className="flex justify-end mt-1">
                                    <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                                        Forgot Password?
                                    </Link>
                                </div>
                            </div>

                            <Button type="submit" className="w-full" size="lg" disabled={loading}>
                                {loading ? "Signing in..." : "Login"}
                            </Button>
                        </form>
                    </CardContent>
                    <CardFooter className="flex flex-col items-center gap-4 border-t border-border pt-6">
                        <button
                            onClick={() => setIsAdmin(!isAdmin)}
                            className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors"
                        >
                            Switch to {isAdmin ? "Student" : "Admin"} Login
                        </button>
                        {!isAdmin && (
                            <p className="text-sm text-center text-muted-foreground w-full bg-secondary/30 p-4 rounded-xl">
                                Don&apos;t have an account?{" "}
                                <Link href="/signup" className="text-primary font-semibold hover:underline">
                                    Sign up here
                                </Link>
                            </p>
                        )}
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
