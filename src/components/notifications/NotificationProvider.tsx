"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface NotificationContextType {
    permission: NotificationPermission;
    requestPermission: () => Promise<void>;
    sendTestNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const [permission, setPermission] = useState<NotificationPermission>(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            return Notification.permission;
        }
        return 'default';
    });

    const requestPermission = useCallback(async () => {
        if (!('Notification' in window)) return;

        const result = await Notification.requestPermission();
        setPermission(result);
        localStorage.setItem('notificationPermissionState', result);
    }, []);

    useEffect(() => {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(reg => console.log('SW Registered:', reg))
                .catch(err => console.error('SW Registration failed:', err));
        }

        // Auto-request permission on first load if default
        const hasAskedOnce = localStorage.getItem('hasAskedNotificationPermission');
        if (!hasAskedOnce && 'Notification' in window && Notification.permission === 'default') {
            setTimeout(() => {
                requestPermission();
                localStorage.setItem('hasAskedNotificationPermission', 'true');
            }, 5000);
        }
    }, [requestPermission]);

    const sendTestNotification = () => {
        if (!('serviceWorker' in navigator) || permission !== 'granted') {
            alert('Please allow notifications first!');
            return;
        }

        navigator.serviceWorker.ready.then(registration => {
            registration.showNotification('Attendance Reminder', {
                body: 'Your AI Deep Learning class ends in 10 minutes. Mark your attendance.',
                icon: '/next.svg',
                badge: '/next.svg',
                tag: 'attendance-reminder',
                data: {
                    url: '/dashboard/attendance/course-wise'
                }
            });
        });
    };

    return (
        <NotificationContext.Provider value={{ permission, requestPermission, sendTestNotification }}>
            {children}
        </NotificationContext.Provider>
    );
}

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) throw new Error('useNotifications must be used within NotificationProvider');
    return context;
};
