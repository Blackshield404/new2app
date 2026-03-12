"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle2, CalendarDays, Activity, ShieldAlert, Instagram, Facebook } from "lucide-react";
import { AttendancePopupManager } from "@/components/notifications/AttendancePopupManager";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans selection:bg-primary/20">
      <AttendancePopupManager />

      {/* Header */}
      <header className="glass-panel sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2.5 rounded-xl">
              <Activity className="w-7 h-7 text-primary" />
            </div>
            <span className="font-bold text-2xl tracking-tight text-foreground">Trackify</span>
          </div>
          <div className="flex gap-4">
            <Link href="/login">
              <Button variant="ghost" className="font-semibold px-6 hover:bg-secondary rounded-xl hidden sm:flex">Login</Button>
            </Link>
            <Link href="/signup">
              <Button className="font-semibold shadow-[0_4px_14px_0_rgba(79,70,229,0.39)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.23)] transition duration-200">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-24 sm:py-32">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-semibold text-sm mb-8 animate-in slide-in-from-bottom-2 fade-in duration-700">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
          Mobile-First Attendance Tracking
        </div>

        <h1 className="max-w-4xl text-5xl sm:text-7xl font-extrabold tracking-tight text-foreground leading-[1.1] mb-8 animate-in slide-in-from-bottom-4 fade-in duration-700 delay-100 text-balance">
          Manage your classes. <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-400">Never miss the threshold.</span>
        </h1>

        <p className="max-w-2xl text-lg sm:text-xl text-muted-foreground mb-12 animate-in slide-in-from-bottom-6 fade-in duration-700 delay-200 text-balance">
          A beautifully minimal dashboard for students. Track timetables, monitor risk levels with instant alerts, and accurately calculate your bunks — all in one secure platform.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto animate-in slide-in-from-bottom-8 fade-in duration-700 delay-300">
          <Link href="/signup" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-bold shadow-[0_4px_14px_0_rgba(79,70,229,0.39)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.23)] hover:-translate-y-1 transition-all duration-300">
              Create Account
            </Button>
          </Link>
          <Link href="/login" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full sm:w-auto h-14 px-8 text-lg font-bold hover:bg-secondary transition-colors duration-300">
              Student / Admin Login
            </Button>
          </Link>
        </div>

        {/* Features Preview */}
        <div className="grid sm:grid-cols-3 gap-8 max-w-5xl mt-32 animate-in slide-in-from-bottom-10 fade-in duration-700 delay-500">
          <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-3xl glass-card hover:-translate-y-2 transition-transform duration-300">
            <div className="bg-primary/10 p-4 rounded-2xl w-16 h-16 flex items-center justify-center">
              <CalendarDays className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Smart Timetables</h3>
            <p className="text-muted-foreground">Manage weekly schedules with built-in clash detection and automated popups.</p>
          </div>

          <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-3xl glass-card hover:-translate-y-2 transition-transform duration-300">
            <div className="bg-success/10 p-4 rounded-2xl w-16 h-16 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Bunk Calculator</h3>
            <p className="text-muted-foreground">Know exactly how many classes you can skip while maintaining a safe 75% margin.</p>
          </div>

          <div className="flex flex-col items-center text-center space-y-4 p-6 rounded-3xl glass-card hover:-translate-y-2 transition-transform duration-300">
            <div className="bg-destructive/10 p-4 rounded-2xl w-16 h-16 flex items-center justify-center">
              <ShieldAlert className="w-8 h-8 text-destructive" />
            </div>
            <h3 className="text-xl font-bold text-foreground">System Alerts</h3>
            <p className="text-muted-foreground">Immediate graphical warnings when attendance drops below minimum thresholds.</p>
          </div>
        </div>
      </main>

      {/* Creator Section */}
      <footer className="glass-panel py-12 mt-auto border-t border-border/50">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="bg-muted p-2 rounded-lg">
              <Activity className="w-5 h-5 text-muted-foreground" />
            </div>
            <span className="font-bold text-foreground">Trackify © 2026</span>
          </div>

          <div className="flex items-center gap-8">
            <div className="text-sm font-medium text-muted-foreground flex items-center gap-2 bg-secondary/50 px-4 py-2 rounded-full">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
              Created by: <span className="text-foreground font-bold">Suprit</span>
            </div>
            <div className="flex gap-4">
              <a href="https://instagram.com/supritsb" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-pink-500 transition-colors bg-secondary p-2 rounded-full hover:bg-pink-500/10">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="https://facebook.com/supritsb" target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-blue-500 transition-colors bg-secondary p-2 rounded-full hover:bg-blue-500/10">
                <Facebook className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
