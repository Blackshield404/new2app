import { redirect } from "next/navigation";

export default function AttendanceRoot() {
    redirect("/dashboard/attendance/course-wise");
}
