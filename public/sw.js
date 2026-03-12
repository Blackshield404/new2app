"use client";

self.addEventListener('push', function (event) {
    const data = event.data ? event.data.json() : {};
    const title = data.title || 'Attendance Reminder';
    const options = {
        body: data.message || 'Time to mark your attendance!',
        icon: '/next.svg',
        badge: '/next.svg',
        tag: 'attendance-reminder',
        renotify: true,
        data: {
            url: data.url || '/dashboard/attendance/course-wise'
        },
        actions: [
            {
                action: 'mark-present',
                title: 'Mark Present',
                icon: '/next.svg'
            },
            {
                action: 'mark-absent',
                title: 'Mark Absent',
                icon: '/next.svg'
            }
        ]
    };

    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
    const notification = event.notification;
    const action = event.action;

    notification.close();

    if (action === 'mark-present' || action === 'mark-absent') {
        // Handle background marking logic here if needed
        // For this demo, we'll just open the app
        event.waitUntil(
            clients.openWindow(notification.data.url + '?status=' + (action === 'mark-present' ? 'PRESENT' : 'ABSENT'))
        );
    } else {
        event.waitUntil(
            clients.openWindow(notification.data.url)
        );
    }
});
