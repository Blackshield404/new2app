"use client";

import { useEffect, useState } from "react";
import { User, Mail, Phone, Building, Layers, GraduationCap, AlertTriangle, LogOut, Edit2, Camera } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { updateProfile, getUserProfile, verifyDeleteCredentials } from "@/lib/actions/profile";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
    const router = useRouter();
    const [user, setUser] = useState<{ id: string, fullName: string, rollNumber: string, email: string, phoneNumber: string, dateOfBirth: string, instituteName: string, branch: string, class: string, semester: string, profilePicture?: string | null, attendanceStartDate?: string | null, attendanceEndDate?: string | null } | null>(null);
    const [newProfilePic, setNewProfilePic] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [_error, setError] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);

    // Settings
    const [popupEnabled, setPopupEnabled] = useState(true);

    // Deletion Wizard State
    const [deleteStage, setDeleteStage] = useState(0); // 0 = standard, 1 = credentials, 2 = confirm, 3 = scheduled
    const [deleteCreds, setDeleteCreds] = useState({ rollNumber: "", phone: "", password: "" });
    const [deleteError, setDeleteError] = useState("");
    const [isVerifyingDeletion, setIsVerifyingDeletion] = useState(false);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            // Fetch live data from DB to get branch/class/semester that aren't in localStorage
            getUserProfile(parsedUser.id).then((res) => {
                if (res.success && res.user) {
                    setUser(res.user as unknown as { id: string; fullName: string; rollNumber: string; email: string; phoneNumber: string; dateOfBirth: string; instituteName: string; branch: string; class: string; semester: string; profilePicture?: string | null; attendanceStartDate?: string | null; attendanceEndDate?: string | null });
                } else {
                    setUser(parsedUser); // fallback
                }
                setLoading(false);
            });
        } else {
            setLoading(false);
        }
    }, []);

    async function handleSave(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSaving(true);
        setError(null);

        const formData = new FormData(e.currentTarget);
        if (!user) return;
        formData.append("id", user.id);

        // Guarantee that permanently disabled inputs are tracked
        if (!formData.has("fullName")) {
            formData.append("fullName", user.fullName);
        }
        if (!formData.has("dateOfBirth")) {
            formData.append("dateOfBirth", user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : "");
        }
        if (newProfilePic) {
            formData.append("profilePicture", newProfilePic);
        }

        const result = await updateProfile(formData);

        if (!result.success) {
            setError(result.error as string);
            setSaving(false);
            return;
        }

        // Update local storage
        const updatedUser = {
            ...user,
            fullName: String(formData.get("fullName") || ""),
            email: String(formData.get("email") || ""),
            phoneNumber: `${formData.get("countryCode")}${formData.get("phoneNumber")}`,
            dateOfBirth: String(formData.get("dateOfBirth") || ""),
            instituteName: String(formData.get("instituteName") || ""),
            branch: String(formData.get("branch") || ""),
            class: String(formData.get("class") || ""),
            semester: String(formData.get("semester") || ""),
            attendanceStartDate: formData.get("attendanceStartDate") ? String(formData.get("attendanceStartDate")) : null,
            attendanceEndDate: formData.get("attendanceEndDate") ? String(formData.get("attendanceEndDate")) : null,
            profilePicture: newProfilePic !== null ? newProfilePic : user.profilePicture
        };
        localStorage.setItem("user", JSON.stringify(updatedUser));
        setUser(updatedUser);

        setSaving(false);
        setIsEditing(false);
        alert("Profile updated successfully!");
    }

    const handleVerifyDeleteCreds = async () => {
        setDeleteError("");
        if (!deleteCreds.rollNumber || !deleteCreds.phone || !deleteCreds.password) {
            setDeleteError("All fields are required to proceed.");
            return;
        }

        setIsVerifyingDeletion(true);

        try {
            if (!user) return;
            const result = await verifyDeleteCredentials(user.id, deleteCreds.rollNumber, deleteCreds.phone, deleteCreds.password);

            if (!result.success) {
                setDeleteError(result.error as string);
                setIsVerifyingDeletion(false);
                return;
            }

            // Proceed to confirmation stage only if verification passes securely
            setDeleteStage(2);
        } catch {
            setDeleteError("An unexpected error occurred. Please try again.");
        } finally {
            setIsVerifyingDeletion(false);
        }
    };

    const handleFinalDelete = () => {
        // Here you would make an API call to set the account status to "Scheduled for Deletion"
        setDeleteStage(3);

        // Clear auth state and redirect after a short delay
        setTimeout(() => {
            localStorage.removeItem("user");
            router.push("/auth/login");
        }, 4000);
    };

    if (loading) return <div>Loading...</div>;

    // Helper to split phone into code and body for UI display
    const phoneFull = user?.phoneNumber || "";
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, prefer-const
    let _defaultCountryCode = "+91";
    // eslint-disable-next-line @typescript-eslint/no-unused-vars, prefer-const
    let _defaultPhoneBody = phoneFull;

    if (phoneFull.startsWith("+")) {
        // basic parser logic for common lengths like +1, +44, +91
        const plusTwo = phoneFull.substring(0, 3);
        const plusThree = phoneFull.substring(0, 4);

        if (["+1", "+44", "+91", "+61", "+86", "+81", "+49"].includes(plusTwo)) {
            _defaultCountryCode = plusTwo;
            _defaultPhoneBody = phoneFull.substring(3);
        } else if (["+1", "+44", "+91", "+61", "+86", "+81", "+49"].includes(plusThree)) {
            _defaultCountryCode = plusThree;
            _defaultPhoneBody = phoneFull.substring(4);
        }
    }


    // File uploader handler
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                alert("Image size should be less than 2MB");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setNewProfilePic(reader.result as string);
                setIsEditing(true); // Auto-enable edit mode when changing picture
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="space-y-8 animate-in slide-in-from-bottom duration-500 pb-20">
            <div className="px-1 flex justify-between items-center">
                <div className="flex flex-col gap-1">
                    <h2 className="text-3xl font-black tracking-tight text-foreground leading-tight">Identity</h2>
                    <p className="text-muted-foreground/60 text-sm font-medium">Coordinate your personal parameters.</p>
                </div>
                <Button variant="ghost" size="icon" className="rounded-full bg-slate-100 hover:bg-slate-200" onClick={() => setIsEditing(!isEditing)}>
                    <Edit2 className="w-5 h-5 text-slate-600" />
                </Button>
            </div>

            {/* Profile Hero Section */}
            <div className="relative flex flex-col items-center">
                <div className="relative group">
                    <div className="w-32 h-32 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white overflow-hidden shadow-2xl shadow-indigo-500/20 border-4 border-white">
                        {user?.profilePicture ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={user.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                            <User className="w-16 h-16 opacity-50" />
                        )}
                    </div>
                    {isEditing && (
                        <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-2xl shadow-xl border border-slate-100 flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors">
                            <Camera className="w-5 h-5 text-indigo-600" />
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        const reader = new FileReader();
                                        reader.onloadend = () => setNewProfilePic(reader.result as string);
                                        reader.readAsDataURL(file);
                                    }
                                }}
                            />
                        </label>
                    )}
                </div>
                <div className="mt-6 text-center">
                    <h3 className="text-2xl font-black text-foreground tracking-tight">{user?.fullName || "Unidentified User"}</h3>
                    <p className="text-sm font-black text-indigo-600/60 uppercase tracking-widest mt-1">{user?.rollNumber || "NULL-REF"}</p>
                </div>
            </div>

            {isEditing ? (
                <form onSubmit={handleSave} className="space-y-6">
                    <Card className="border-0 shadow-2xl bg-white rounded-[2.5rem] overflow-hidden">
                        <CardContent className="p-6 sm:p-10 space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Communication</Label>
                                    <Input name="email" defaultValue={user?.email} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" placeholder="email@example.com" />
                                </div>
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Node</Label>
                                    <Input name="instituteName" defaultValue={user?.instituteName} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" placeholder="University Name" />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Branch</Label>
                                    <Input name="branch" defaultValue={user?.branch} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" />
                                </div>
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Class</Label>
                                    <Input name="class" defaultValue={user?.class} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" />
                                </div>
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Sem</Label>
                                    <Input name="semester" defaultValue={user?.semester} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Attendance Start Date</Label>
                                    <Input type="date" name="attendanceStartDate" defaultValue={user?.attendanceStartDate || ""} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" />
                                </div>
                                <div className="space-y-4">
                                    <Label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">Attendance End Date</Label>
                                    <Input type="date" name="attendanceEndDate" defaultValue={user?.attendanceEndDate || ""} className="h-14 rounded-2xl bg-slate-50/50 border-slate-100 font-bold px-5" />
                                </div>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <Button type="button" variant="outline" className="flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest" onClick={() => setIsEditing(false)}>Abort</Button>
                                <Button type="submit" className="flex-[2] h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 font-black text-[10px] uppercase tracking-widest shadow-xl shadow-indigo-600/20" disabled={saving}>
                                    {saving ? "Synchronizing..." : "Synchronize Profile"}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </form>
            ) : (
                <div className="space-y-6">
                    {/* Information Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-1">
                        {[
                            { icon: Mail, label: 'Communication', value: user?.email, color: 'text-blue-500' },
                            { icon: Phone, label: 'Coordinates', value: user?.phoneNumber, color: 'text-emerald-500' },
                            { icon: Building, label: 'Node', value: user?.instituteName, color: 'text-amber-500' },
                            { icon: GraduationCap, label: 'Discipline', value: `${user?.branch || 'N/A'} - ${user?.class || 'N/A'}`, color: 'text-purple-500' }
                        ].map((item, i) => (
                            <Card key={i} className="border-0 shadow-xl bg-white rounded-[2rem] overflow-hidden">
                                <CardContent className="p-5 flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100 ${item.color}`}>
                                        <item.icon className="w-6 h-6" />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[9px] font-black text-muted-foreground/40 uppercase tracking-widest leading-none mb-1">{item.label}</span>
                                        <span className="text-sm font-black text-foreground truncate max-w-[180px]">{item.value || "NOT-SET"}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {/* Settings & Analytics Section */}
                    <Card className="border-0 shadow-2xl bg-white rounded-[2.5rem] overflow-hidden mx-1">
                        <CardHeader className="px-8 pt-8 pb-4">
                            <CardTitle className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-[0.2em]">Operational Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="px-8 pb-8 space-y-4">
                            <div className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                                <div className="flex items-center gap-3">
                                    <AlertTriangle className="w-5 h-5 text-indigo-500" />
                                    <span className="text-sm font-black text-foreground">Background Intercept</span>
                                </div>
                                <div className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${popupEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`} onClick={() => setPopupEnabled(!popupEnabled)}>
                                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${popupEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    localStorage.removeItem("user");
                                    router.push("/auth/login");
                                }}
                                className="w-full h-14 rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl transition-all"
                            >
                                <LogOut className="w-4 h-4" /> Terminate Session
                            </button>
                        </CardContent>
                    </Card>

                    {/* Danger Zone */}
                    <div className="px-4">
                        <button
                            onClick={() => setDeleteStage(1)}
                            className="w-full py-4 text-[9px] font-black text-red-500/40 hover:text-red-500 uppercase tracking-[0.3em] transition-colors"
                        >
                            Delete Account
                        </button>
                    </div>
                </div>
            )}

            {/* Deletion Overlay */}
            {deleteStage > 0 && (
                <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-300">
                    <Card className="w-full max-w-md border-0 shadow-2xl bg-white rounded-[3rem] overflow-hidden animate-in slide-in-from-bottom duration-500">
                        <div className="p-10 space-y-8 flex flex-col items-center text-center">
                            {deleteStage === 1 && (
                                <>
                                    <div className="w-20 h-20 bg-red-50 rounded-[2rem] flex items-center justify-center border border-red-500/10">
                                        <AlertTriangle className="w-10 h-10 text-red-500" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-2xl font-black text-foreground uppercase tracking-tight">Security Check</h3>
                                        <p className="text-sm font-bold text-muted-foreground/60 leading-relaxed">Identity verification required to initiate account decommissioning.</p>
                                    </div>
                                    <div className="w-full space-y-4">
                                        <Input
                                            placeholder="Roll Number"
                                            className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold px-5"
                                            value={deleteCreds.rollNumber}
                                            onChange={(e) => setDeleteCreds({ ...deleteCreds, rollNumber: e.target.value })}
                                        />
                                        <Input
                                            type="password"
                                            placeholder="Security Access Key"
                                            className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold px-5"
                                            value={deleteCreds.password}
                                            onChange={(e) => setDeleteCreds({ ...deleteCreds, password: e.target.value })}
                                        />
                                        {deleteError && <p className="text-[10px] font-black text-red-500 uppercase">{deleteError}</p>}
                                        <div className="flex gap-3 pt-2">
                                            <Button variant="outline" className="flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest" onClick={() => setDeleteStage(0)}>Abort</Button>
                                            <Button className="flex-[2] h-14 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-red-600/20" onClick={handleVerifyDeleteCreds} disabled={isVerifyingDeletion}>
                                                {isVerifyingDeletion ? "Analyzing..." : "Verify Access"}
                                            </Button>
                                        </div>
                                    </div>
                                </>
                            )}
                            {deleteStage === 2 && (
                                <>
                                    <div className="w-20 h-20 bg-red-600 rounded-[2rem] flex items-center justify-center shadow-xl shadow-red-600/30">
                                        <AlertTriangle className="w-10 h-10 text-white" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-2xl font-black text-foreground uppercase tracking-tight">Final Warning</h3>
                                        <p className="text-sm font-bold text-muted-foreground/60 leading-relaxed">Decommissioning will purge all temporal attendance data. This action is irreversible.</p>
                                    </div>
                                    <div className="w-full flex flex-col gap-3">
                                        <Button className="h-16 rounded-3xl bg-red-600 hover:bg-red-700 text-white font-black text-[11px] uppercase tracking-widest shadow-xl shadow-red-600/40" onClick={handleFinalDelete}>
                                            Execute Permanent Purge
                                        </Button>
                                        <Button variant="ghost" className="h-14 rounded-2xl font-black text-[10px] text-muted-foreground uppercase tracking-widest" onClick={() => setDeleteStage(0)}>Abort Mission</Button>
                                    </div>
                                </>
                            )}
                            {deleteStage === 3 && (
                                <>
                                    <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center animate-pulse">
                                        <Layers className="w-12 h-12 text-white" />
                                    </div>
                                    <div className="space-y-4">
                                        <h3 className="text-2xl font-black text-foreground uppercase tracking-tight">System Purge Active</h3>
                                        <p className="text-sm font-bold text-muted-foreground/60 leading-relaxed italic">Synchronizing decommissioning across the grid... Redirecting in pulses.</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
