"use client";

import React, { useState, useRef, useEffect } from 'react';
import { ChevronRight, ChevronLeft, X as XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SwipeButtonProps {
    onConfirm: (newStatus: "PRESENT" | "ABSENT" | "UNMARKED") => void;
    statusState?: "PRESENT" | "ABSENT" | "UNMARKED";
    disabled?: boolean;
    className?: string;
}

export function SwipeButton({
    onConfirm,
    statusState = "UNMARKED",
    disabled = false,
    className
}: SwipeButtonProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [startX, setStartX] = useState(0);
    const [left, setLeft] = useState(0);

    // Track internal local state to immediately show UI changes during drag
    const [status, setStatus] = useState<"PRESENT" | "ABSENT" | "UNMARKED">(statusState);
    const containerRef = useRef<HTMLDivElement>(null);
    const thumbRef = useRef<HTMLDivElement>(null);

    // Sync with external state changes (e.g., initial load)
    useEffect(() => {
        setStatus(statusState);
    }, [statusState]);

    // Always position thumb correctly at 0 when not dragging
    useEffect(() => {
        if (!isDragging) {
            setLeft(0);
        }
    }, [status, isDragging]);

    const handleDragStart = (clientX: number) => {
        if (disabled) return;
        setIsDragging(true);
        setStartX(clientX - left);
    };

    const handleDragMove = (clientX: number) => {
        if (!isDragging || disabled) return;

        const containerWidth = containerRef.current?.clientWidth || 0;
        const thumbWidth = thumbRef.current?.clientWidth || 0;
        const maxLeft = containerWidth - thumbWidth - 8; // 4px padding on each side

        let newLeft = clientX - startX;

        if (newLeft < 0) newLeft = 0;
        if (newLeft > maxLeft) newLeft = maxLeft;

        setLeft(newLeft);
    };

    const handleDragEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);

        const containerWidth = containerRef.current?.clientWidth || 0;
        const maxLeft = containerWidth - (thumbRef.current?.clientWidth || 0) - 8;

        // If swiped past 70% of the bar, trigger state change
        if (left >= maxLeft * 0.70) {
            let nextState: "PRESENT" | "ABSENT" | "UNMARKED" = "PRESENT";
            if (status === "UNMARKED") nextState = "PRESENT";
            else if (status === "PRESENT") nextState = "ABSENT";
            else if (status === "ABSENT") nextState = "UNMARKED";

            setStatus(nextState);
            onConfirm(nextState);
        }

        // Always snap back to the left
        setLeft(0);
    };

    // Determine colors/text based on state
    const bgClass = status === "PRESENT" ? "bg-green-500/90 shadow-green-500/20"
        : status === "ABSENT" ? "bg-red-500/90 shadow-red-500/20"
            : "bg-primary shadow-primary/20"; // UNMARKED defaults to primary blue

    let labelText = "Swipe to Mark Present";
    if (status === "PRESENT") labelText = "Swipe to Mark Absent";
    if (status === "ABSENT") labelText = "Swipe to Unmark";

    return (
        <div
            ref={containerRef}
            className={cn(
                "relative h-12 w-full rounded-2xl overflow-hidden flex items-center select-none transition-colors duration-300 shadow-inner",
                bgClass,
                disabled && "opacity-50 cursor-not-allowed",
                className
            )}
            style={{ touchAction: 'none' }}
        >
            <div className="absolute inset-0 flex items-center justify-center font-bold text-sm text-primary-foreground pointer-events-none z-0 tracking-wide transition-opacity">
                {labelText}
            </div>

            <div
                ref={thumbRef}
                className={cn(
                    "absolute left-1 h-10 w-12 bg-background rounded-xl shadow-sm flex items-center justify-center cursor-grab active:cursor-grabbing z-10 transition-transform",
                    !isDragging ? "duration-300 ease-out" : "duration-0",
                    disabled && "cursor-not-allowed hidden"
                )}
                style={{ transform: `translateX(${left}px)` }}
                onMouseDown={(e) => handleDragStart(e.clientX)}
                onMouseMove={(e) => {
                    if (isDragging) {
                        e.preventDefault();
                        handleDragMove(e.clientX);
                    }
                }}
                onMouseUp={handleDragEnd}
                onMouseLeave={handleDragEnd}
                onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
                onTouchMove={(e) => {
                    if (isDragging) {
                        handleDragMove(e.touches[0].clientX);
                    }
                }}
                onTouchEnd={handleDragEnd}
            >
                {status === "PRESENT" ? (
                    <XIcon className="w-5 h-5 text-red-500" />
                ) : status === "ABSENT" ? (
                    <ChevronLeft className="w-5 h-5 text-muted-foreground" />
                ) : (
                    <ChevronRight className="w-5 h-5 text-foreground" />
                )}
            </div>

            {/* Shimmer effect works for all states */}
            {!disabled && (
                <div className="absolute inset-0 -translate-x-full animate-[shimmer_2.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent z-0 pointer-events-none" />
            )}
        </div>
    );
}
