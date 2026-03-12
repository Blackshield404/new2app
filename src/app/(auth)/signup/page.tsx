"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signupUser } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import Link from "next/link";

export default function SignupPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setError(null);

        const formData = new FormData(event.currentTarget);
        const result = await signupUser(formData);

        if (!result.success) {
            setError(result.error as string);
            setLoading(false);
            return;
        }

        // On Success
        setSuccess(true);

        // Auto-login flow (in a real app, set cookies here).
        // For now we set simple localStorage auth.
        localStorage.setItem("user", JSON.stringify(result.user));

        // Redirect directly to Dashboard per specs
        setTimeout(() => {
            router.push("/dashboard");
        }, 1500);
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-2 sm:p-4 bg-background">
            <div className="w-full max-w-md animate-in">
                <Card className="glass-card">
                    <CardHeader className="text-center pb-2 pt-4">
                        <CardTitle className="text-2xl font-bold tracking-tight text-primary">Student Signup</CardTitle>
                        <CardDescription className="text-xs">Join the Attendance Tracker</CardDescription>
                    </CardHeader>
                    <CardContent className="pb-4">
                        {success ? (
                            <div className="bg-success-light text-success p-4 rounded-xl text-center mb-6 font-medium animate-in">
                                Account created successfully! Redirecting...
                            </div>
                        ) : (
                            <form onSubmit={onSubmit} className="space-y-3">
                                {error && (
                                    <div className="bg-destructive/10 text-destructive text-sm p-2 rounded-xl text-center font-medium animate-in">
                                        {error}
                                    </div>
                                )}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="fullName" className="text-xs">Full Name</Label>
                                        <Input id="fullName" name="fullName" required placeholder="John Doe" className="h-9 text-sm" />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="rollNumber" className="text-xs">Roll Number</Label>
                                        <Input id="rollNumber" name="rollNumber" required placeholder="CS24001" className="h-9 text-sm" />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="email" className="text-xs">Email Address</Label>
                                    <Input id="email" name="email" type="email" required placeholder="john@example.com" className="h-9 text-sm" />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="dateOfBirth" className="text-xs">Date of Birth</Label>
                                        <Input id="dateOfBirth" name="dateOfBirth" type="date" required className="h-9 text-sm" />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="phoneNumber" className="text-xs">Phone Number</Label>
                                        <div className="flex gap-2">
                                            <select
                                                name="countryCode"
                                                className="w-20 flex h-9 items-center justify-between rounded-md border border-input bg-background px-2 py-1 text-xs ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                defaultValue="+91"
                                                required
                                            >
                                                <option value="+1">+1</option>
                                                <option value="+44">+44</option>
                                                <option value="+91">+91</option>
                                                <option value="+61">+61</option>
                                                <option value="+86">+86</option>
                                            </select>
                                            <Input id="phoneNumber" name="phoneNumber" type="tel" required placeholder="9876543210" className="flex-1 min-w-0 h-9 text-sm" />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="branch" className="text-xs">Branch</Label>
                                        <Input id="branch" name="branch" required placeholder="CSE" className="h-9 text-sm" />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="class" className="text-xs">Class / Sec</Label>
                                        <Input id="class" name="class" required placeholder="A" className="h-9 text-sm" />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="semester" className="text-xs">Semester</Label>
                                        <Input id="semester" name="semester" required placeholder="3" className="h-9 text-sm" />
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <Label htmlFor="instituteName" className="text-xs">Institute Name</Label>
                                    <Input id="instituteName" name="instituteName" required placeholder="University Name" className="h-9 text-sm" />
                                </div>

                                <div className="space-y-1 pb-1">
                                    <Label htmlFor="password" className="text-xs">Password</Label>
                                    <Input id="password" name="password" type="password" required placeholder="••••••••" minLength={6} className="h-9 text-sm" />
                                </div>

                                <Button type="submit" className="w-full h-9" size="sm" disabled={loading}>
                                    {loading ? "Creating Account..." : "Create Account"}
                                </Button>
                            </form>
                        )}
                    </CardContent>
                    <CardFooter className="flex justify-center border-t border-border pt-4 pb-4">
                        <p className="text-xs text-center text-muted-foreground">
                            Already have an account?{" "}
                            <Link href="/login" className="text-primary font-semibold hover:underline">
                                Login here
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
