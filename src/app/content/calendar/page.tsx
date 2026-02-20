'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, ChevronRight, ChevronLeft, Plus, GripVertical } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths } from 'date-fns';
import { CalendarEntry, ContentStatus } from '@/types';
import { generateId } from '@/lib/utils';

const statusColors: Record<ContentStatus, string> = {
    draft: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    approved: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    scheduled: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    published: 'bg-green-500/20 text-green-400 border-green-500/30',
};

const demoEntries: CalendarEntry[] = [
    { id: generateId(), date: format(new Date(), 'yyyy-MM-05'), title: 'AI Career Blog Post', channel: 'Blog', campaign: 'Awareness', status: 'approved' },
    { id: generateId(), date: format(new Date(), 'yyyy-MM-08'), title: 'Course Launch Instagram', channel: 'Instagram', campaign: 'Launch', status: 'scheduled' },
    { id: generateId(), date: format(new Date(), 'yyyy-MM-12'), title: 'Student Success Story', channel: 'LinkedIn', campaign: 'Social Proof', status: 'draft' },
    { id: generateId(), date: format(new Date(), 'yyyy-MM-15'), title: 'Meta Ad Campaign', channel: 'Meta Ads', campaign: 'Enrollment', status: 'published' },
    { id: generateId(), date: format(new Date(), 'yyyy-MM-18'), title: 'Webinar Promo Email', channel: 'Email', campaign: 'Webinar', status: 'scheduled' },
    { id: generateId(), date: format(new Date(), 'yyyy-MM-22'), title: 'SEO Pillar Article', channel: 'Blog', campaign: 'SEO', status: 'draft' },
    { id: generateId(), date: format(new Date(), 'yyyy-MM-25'), title: 'Reel: Day in Life', channel: 'Instagram', campaign: 'Engagement', status: 'draft' },
];

export default function CalendarPage() {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [entries] = useState<CalendarEntry[]>(demoEntries);

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startDay = monthStart.getDay();

    const getEntriesForDate = (date: string) => entries.filter(e => e.date === date);

    return (
        <div className="max-w-6xl space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-1">
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                    <Calendar className="w-4 h-4" /><span>Content Suite</span><ChevronRight className="w-3 h-3" /><span className="text-white">Content Calendar</span>
                </div>
                <h1 className="text-2xl font-bold text-white">Content Calendar</h1>
                <p className="text-sm text-[var(--foreground-muted)]">Plan and schedule content across all channels</p>
            </motion.div>

            {/* Calendar Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.1] text-white transition-colors">
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <h2 className="text-lg font-semibold text-white min-w-[200px] text-center">
                        {format(currentMonth, 'MMMM yyyy')}
                    </h2>
                    <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.1] text-white transition-colors">
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
                <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-semibold hover:from-purple-500 hover:to-blue-500 transition-all shadow-lg shadow-purple-500/25">
                    <Plus className="w-4 h-4" /> Add Content
                </button>
            </motion.div>

            {/* Calendar Grid */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card-glass overflow-hidden">
                {/* Day Headers */}
                <div className="grid grid-cols-7 border-b border-white/[0.06]">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="py-3 text-center text-xs font-semibold text-[var(--foreground-muted)] uppercase tracking-wider">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Day Cells */}
                <div className="grid grid-cols-7">
                    {/* Empty cells for start offset */}
                    {Array.from({ length: startDay }).map((_, i) => (
                        <div key={`empty-${i}`} className="min-h-[120px] border-b border-r border-white/[0.04] bg-white/[0.01]" />
                    ))}

                    {days.map(day => {
                        const dateStr = format(day, 'yyyy-MM-dd');
                        const dayEntries = getEntriesForDate(dateStr);
                        const today = isToday(day);

                        return (
                            <div key={dateStr} className={`min-h-[120px] border-b border-r border-white/[0.04] p-2 transition-colors hover:bg-white/[0.02] ${!isSameMonth(day, currentMonth) ? 'opacity-30' : ''}`}>
                                <div className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${today ? 'bg-purple-500 text-white' : 'text-[var(--foreground-muted)]'}`}>
                                    {format(day, 'd')}
                                </div>
                                <div className="space-y-1">
                                    {dayEntries.map(entry => (
                                        <div key={entry.id} className={`text-[10px] px-2 py-1 rounded-md border cursor-pointer transition-all hover:scale-[1.02] ${statusColors[entry.status]}`}>
                                            <div className="flex items-center gap-1">
                                                <GripVertical className="w-2.5 h-2.5 opacity-50" />
                                                <span className="truncate font-medium">{entry.title}</span>
                                            </div>
                                            <span className="opacity-60">{entry.channel}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </motion.div>

            {/* Legend */}
            <div className="flex items-center gap-4">
                {Object.entries(statusColors).map(([status, color]) => (
                    <div key={status} className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-sm border ${color}`} />
                        <span className="text-xs text-[var(--foreground-muted)] capitalize">{status}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
