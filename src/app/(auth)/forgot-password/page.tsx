"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { Mail, Smartphone } from "lucide-react";

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [method, setMethod] = useState<"email" | "sms" | null>(null);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);

        // Fake Server action for now
        setTimeout(() => {
            setLoading(false);
            setSuccess(true);
        }, 1000);
    }

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-background">
                <Card className="w-full max-w-md glass-card text-center py-6 px-4 animate-in">
                    <CardHeader>
                        <div className="mx-auto bg-success/10 p-4 rounded-full w-16 h-16 flex items-center justify-center mb-4">
                            <Mail className="w-8 h-8 text-success" />
                        </div>
                        <CardTitle className="text-2xl font-bold tracking-tight text-primary">Check Your {method === 'email' ? 'Inbox' : 'Messages'}</CardTitle>
                        <CardDescription className="mt-2 text-base">
                            We&apos;ve sent a password reset {method === 'email' ? 'link' : 'OTP'} to your registered {method}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground mb-6">
                            Didn&apos;t receive it? Check your spam folder or try again.
                        </p>
                        <Button variant="outline" className="w-full mb-3" onClick={() => setSuccess(false)}>
                            Try another method
                        </Button>
                        <Button className="w-full" onClick={() => router.push("/login")}>
                            Back to Login
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-background">
            <div className="w-full max-w-md animate-in">
                <Card className="glass-card">
                    <CardHeader className="text-center pb-2">
                        <CardTitle className="text-3xl font-bold tracking-tight text-primary">
                            Forgot Password
                        </CardTitle>
                        <CardDescription>
                            Choose how you want to reset your password
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!method ? (
                            <div className="flex flex-col gap-4 mt-4">
                                <button
                                    onClick={() => setMethod("email")}
                                    className="flex items-center gap-4 p-4 rounded-2xl border border-border hover:border-primary hover:bg-primary/5 transition-all text-left group"
                                >
                                    <div className="bg-primary/10 p-3 rounded-xl group-hover:bg-primary/20 transition-colors">
                                        <Mail className="w-6 h-6 text-primary" />
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-foreground">Reset via Email</h4>
                                        <p className="text-sm text-muted-foreground">Send a secure link to your email</p>
                                    </div>
                                </button>

                                <button
                                    onClick={() => setMethod("sms")}
                                    className="flex items-center gap-4 p-4 rounded-2xl border border-border hover:border-primary hover:bg-primary/5 transition-all text-left group"
                                >
                                    <div className="bg-primary/10 p-3 rounded-xl group-hover:bg-primary/20 transition-colors">
                                        <Smartphone className="w-6 h-6 text-primary" />
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-foreground">Reset via SMS</h4>
                                        <p className="text-sm text-muted-foreground">Send a 6-digit OTP to your phone</p>
                                    </div>
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={onSubmit} className="space-y-4 mt-4 animate-in">
                                <div className="space-y-1">
                                    <Label htmlFor="contact">
                                        {method === "email" ? "Registered Email Address" : "Registered Phone Number"}
                                    </Label>
                                    <Input
                                        id="contact"
                                        name="contact"
                                        type={method === "email" ? "email" : "tel"}
                                        required
                                        placeholder={method === "email" ? "john@example.com" : "+1234567890"}
                                    />
                                </div>

                                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                                    {loading ? "Sending..." : `Send Reset ${method === 'email' ? 'Link' : 'OTP'}`}
                                </Button>

                                <Button type="button" variant="ghost" className="w-full" onClick={() => setMethod(null)}>
                                    Change Method
                                </Button>
                            </form>
                        )}
                    </CardContent>
                    <CardFooter className="flex justify-center border-t border-border pt-6 mt-2">
                        <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors">
                            Remembered your password? Login
                        </Link>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
