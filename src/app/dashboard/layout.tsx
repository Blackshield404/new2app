"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    CalendarDays,
    CheckCircle,
    Calculator,
    User as UserIcon,
    LogOut,
    Bell,
    ChevronDown,
    BarChart3
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { getUserProfile } from "@/lib/actions/profile";
import { AttendancePopupManager } from "@/components/notifications/AttendancePopupManager";
import { NotificationProvider } from "@/components/notifications/NotificationProvider";

type NavItem = {
    href?: string;
    icon: React.ElementType;
    label: string;
    subItems?: { href: string; label: string }[];
};

const navItems: NavItem[] = [
    { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
    { href: "/dashboard/timetable", icon: CalendarDays, label: "Timetable" },
    {
        icon: CheckCircle,
        label: "Attendance",
        subItems: [
            { href: "/dashboard/attendance/course-wise", label: "Course-wise attendance" },
            { href: "/dashboard/attendance/daily", label: "Daily attendance" }
        ]
    },
    { href: "/dashboard/bunk-calculator", icon: Calculator, label: "Bunk Calc" },
    { href: "/dashboard/profile", icon: UserIcon, label: "Profile" },
    {
        icon: Bell,
        label: "Settings",
        subItems: [
            { href: "/dashboard/settings/notifications", label: "Notifications" }
        ]
    }
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_isMobileMenuOpen, _setIsMobileMenuOpen] = useState(false);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [user, setUser] = useState<{ id?: string, role?: string, fullName?: string, semester?: string, profilePicture?: string | null } | null>(null);
    const [expandedMenu, setExpandedMenu] = useState<string | null>("Attendance");

    const [notifications, setNotifications] = useState([
        {
            id: 1,
            title: "Low Attendance Alert",
            message: "Your attendance in Data Structures is currently at 72%. Try to attend the next class!",
            time: "Just now",
            read: false,
        }
    ]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const handleMarkAsRead = (id: number) => {
        setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const handleMarkAllAsRead = () => {
        setNotifications(notifications.map(n => ({ ...n, read: true })));
        setIsNotificationOpen(false);
    };

    useEffect(() => {
        // Auth check
        const storedUser = localStorage.getItem("user");
        if (!storedUser) {
            router.push("/login");
        } else {
            const parsedUser = JSON.parse(storedUser);
            // Fetch live profile to get semantic data like semester/branch
            getUserProfile(parsedUser.id).then((res) => {
                if (res.success && res.user) {
                    setUser({
                        id: res.user.id,
                        role: res.user.role,
                        fullName: res.user.fullName ?? undefined,
                        semester: res.user.semester ?? undefined,
                        profilePicture: res.user.profilePicture,
                    });
                } else {
                    setUser(parsedUser);
                }
            });
        }
    }, [router]);

    const handleLogout = () => {
        localStorage.removeItem("user");
        router.push("/login");
    };

    return (
        <NotificationProvider>
            <div className="min-h-screen bg-background flex flex-col md:flex-row pb-20 md:pb-0">
                <AttendancePopupManager />

                {/* Desktop Sidebar (Hidden on mobile) */}
                <aside className="hidden md:flex w-72 flex-col glass-panel border-r border-border sticky top-0 h-screen z-40">
                    <div className="p-8">
                        <div className="flex items-center gap-3">
                            <div className="bg-primary p-2.5 rounded-2xl shadow-lg shadow-primary/20">
                                <LayoutDashboard className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="font-black text-xl text-foreground tracking-tight">Trackify</h1>
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-50">Attendance Engine</p>
                            </div>
                        </div>
                    </div>

                    <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.href || (item.subItems && item.subItems.some(sub => pathname === sub.href));
                            const isExpanded = expandedMenu === item.label;

                            return (
                                <div key={item.label}>
                                    {item.href ? (
                                        <Link
                                            href={item.href}
                                            className={cn(
                                                "w-full flex items-center gap-3.5 px-5 py-3.5 rounded-2xl transition-all duration-300 group",
                                                isActive
                                                    ? "bg-primary text-white shadow-lg shadow-primary/25"
                                                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                                            )}
                                        >
                                            <Icon className={cn("w-5 h-5", isActive ? "text-white" : "group-hover:scale-110 transition-transform")} />
                                            <span className="font-bold text-sm">{item.label}</span>
                                        </Link>
                                    ) : (
                                        <button
                                            onClick={() => setExpandedMenu(isExpanded ? null : item.label)}
                                            className={cn(
                                                "w-full flex items-center justify-between px-5 py-3.5 rounded-2xl transition-all duration-300 group",
                                                isActive && !isExpanded
                                                    ? "bg-primary/5 text-primary"
                                                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                                            )}
                                        >
                                            <div className="flex items-center gap-3.5">
                                                <Icon className={cn("w-5 h-5", isActive ? "text-primary" : "group-hover:scale-110 transition-transform")} />
                                                <span className="font-bold text-sm tracking-tight">{item.label}</span>
                                            </div>
                                            <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isExpanded && "rotate-180")} />
                                        </button>
                                    )}

                                    {item.subItems && isExpanded && (
                                        <div className="mt-1.5 ml-11 space-y-1 animate-in slide-in-from-top-2 duration-300">
                                            {item.subItems.map((sub) => {
                                                const isSubActive = pathname === sub.href;
                                                return (
                                                    <Link
                                                        key={sub.href}
                                                        href={sub.href}
                                                        className={cn(
                                                            "block px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200",
                                                            isSubActive
                                                                ? "text-primary bg-primary/10"
                                                                : "text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                                                        )}
                                                    >
                                                        {sub.label}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </nav>

                    <div className="p-4 mt-auto">
                        <div className="glass-card p-4 flex items-center gap-3 border border-border/40">
                            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center font-black text-primary overflow-hidden border-2 border-background">
                                {user?.profilePicture ? (
                                    <img src={user.profilePicture} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    user?.fullName?.charAt(0) || "U"
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-foreground truncate">{user?.fullName || "Student Name"}</p>
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">
                                    {user?.semester ? `Sem ${user.semester}` : "Academic Profile"}
                                </p>
                            </div>
                            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive transition-colors">
                                <LogOut className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="flex-1 flex flex-col min-w-0 bg-[#f8fafd]">
                    {/* Header */}
                    <header className="sticky top-0 z-30 flex items-center h-20 px-4 md:px-8 border-b border-border/40 bg-background/80 backdrop-blur-xl">
                        <div className="flex-1 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="md:hidden bg-primary/10 p-2 rounded-xl">
                                    <LayoutDashboard className="w-5 h-5 text-primary" />
                                </div>
                                <h2 className="font-black text-lg md:text-xl text-foreground tracking-tight">
                                    {navItems.find(i => pathname === i.href || i.subItems?.some(s => pathname === s.href))?.label || "Dashboard"}
                                </h2>
                            </div>

                            <div className="flex items-center gap-2 md:gap-4">
                                <div className="relative">
                                    <Button variant="outline" size="icon" className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-background border-border/40 relative group" onClick={() => setIsNotificationOpen(!isNotificationOpen)}>
                                        <Bell className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                        {unreadCount > 0 && (
                                            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-destructive border-2 border-background rounded-full animate-pulse" />
                                        )}
                                    </Button>

                                    {isNotificationOpen && (
                                        <div className="absolute top-full right-0 mt-4 w-80 md:w-96 glass-panel border border-border shadow-2xl rounded-3xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-4">
                                            <div className="p-6 border-b border-border/40 flex justify-between items-center bg-secondary/5">
                                                <h3 className="font-black text-sm tracking-tight">Notifications</h3>
                                                {unreadCount > 0 && (
                                                    <span className="text-[10px] bg-destructive/10 text-destructive px-2.5 py-1 rounded-full font-black uppercase tracking-widest">{unreadCount} New</span>
                                                )}
                                            </div>
                                            <div className="max-h-[400px] overflow-y-auto">
                                                {notifications.length > 0 ? (
                                                    notifications.map(n => (
                                                        <div key={n.id} onClick={() => handleMarkAsRead(n.id)} className={cn("p-6 border-b border-border/20 hover:bg-secondary/40 transition-all cursor-pointer group", !n.read && "bg-primary/[0.02]")}>
                                                            <div className="flex gap-4">
                                                                <div className={cn("p-2.5 rounded-xl h-fit transition-colors", n.read ? "bg-secondary" : "bg-destructive/10 group-hover:bg-destructive/20")}>
                                                                    <CalendarDays className={cn("w-5 h-5", n.read ? "text-muted-foreground" : "text-destructive")} />
                                                                </div>
                                                                <div>
                                                                    <p className={cn("text-sm text-foreground", n.read ? "font-medium" : "font-bold")}>{n.title}</p>
                                                                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{n.message}</p>
                                                                    <p className="text-xs text-muted-foreground mt-2 font-medium">{n.time}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="p-8 text-center text-muted-foreground text-sm">No notifications</div>
                                                )}
                                            </div>
                                            {notifications.length > 0 && (
                                                <div className="p-3 text-center bg-secondary/20 border-t border-border/50">
                                                    <button className="text-sm text-primary font-semibold hover:text-primary/80 hover:underline transition-colors" onClick={handleMarkAllAsRead}>
                                                        Mark all as read
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </header>

                    <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full animate-in">
                        {children}
                    </div>
                </main>

                {/* Bottom Navigation (Mobile Only) */}
                <nav className="md:hidden fixed bottom-6 left-6 right-6 h-16 bg-[#0f172a]/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-3xl flex items-center justify-around px-4 z-50">
                    <Link href="/dashboard" className={cn("flex flex-col items-center gap-1 transition-all", pathname === "/dashboard" ? "text-primary" : "text-[#94a3b8]")}>
                        <LayoutDashboard className={cn("w-6 h-6", pathname === "/dashboard" && "animate-pulse")} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Dash</span>
                    </Link>
                    <Link href="/dashboard/attendance/daily" className={cn("flex flex-col items-center gap-1 transition-all", pathname === "/dashboard/attendance/daily" ? "text-primary" : "text-[#94a3b8]")}>
                        <CheckCircle className={cn("w-6 h-6", pathname === "/dashboard/attendance/daily" && "animate-pulse")} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Attend</span>
                    </Link>
                    <Link href="/dashboard/timetable" className={cn("flex flex-col items-center gap-1 transition-all", pathname === "/dashboard/timetable" ? "text-primary" : "text-[#94a3b8]")}>
                        <CalendarDays className={cn("w-6 h-6", pathname === "/dashboard/timetable" && "animate-pulse")} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Time</span>
                    </Link>
                    <Link href="/dashboard/attendance/course-wise" className={cn("flex flex-col items-center gap-1 transition-all", pathname === "/dashboard/attendance/course-wise" ? "text-primary" : "text-[#94a3b8]")}>
                        <BarChart3 className={cn("w-6 h-6", pathname === "/dashboard/attendance/course-wise" && "animate-pulse")} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Stats</span>
                    </Link>
                    <Link href="/dashboard/profile" className={cn("flex flex-col items-center gap-1 transition-all", pathname === "/dashboard/profile" ? "text-primary" : "text-[#94a3b8]")}>
                        <UserIcon className={cn("w-6 h-6", pathname === "/dashboard/profile" && "animate-pulse")} />
                        <span className="text-[9px] font-black uppercase tracking-widest">Self</span>
                    </Link>
                </nav>
            </div>
        </NotificationProvider>
    );
}
