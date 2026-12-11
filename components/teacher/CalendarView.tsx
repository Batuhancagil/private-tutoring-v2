'use client';

import { useState, useMemo, useCallback } from 'react';
import { getCalendarMonthDays, getCalendarWeekDays, getAssignmentsForDate, formatCalendarDate, navigateMonth, navigateWeek, navigateDay, isToday, isCurrentMonth } from '@/lib/calendar-helpers';
import { getStudentColor } from '@/lib/utils';
import { AssignmentDetailTooltip } from './AssignmentDetailTooltip';
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarViewProps {
  assignments: any[];
  viewType: 'monthly' | 'weekly' | 'daily';
  onViewTypeChange?: (viewType: 'monthly' | 'weekly' | 'daily') => void;
  onDateChange?: (date: Date) => void;
  onAssignmentClick?: (assignment: any) => void;
}

export function CalendarView({
  assignments,
  viewType,
  onViewTypeChange,
  onDateChange,
  onAssignmentClick,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [hoveredAssignment, setHoveredAssignment] = useState<any | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [dailyDetailOpen, setDailyDetailOpen] = useState(false);

  // Get calendar days based on view type
  const calendarDays = useMemo(() => {
    switch (viewType) {
      case 'monthly':
        return getCalendarMonthDays(currentDate);
      case 'weekly':
        return getCalendarWeekDays(currentDate);
      case 'daily':
        return [currentDate];
      default:
        return getCalendarMonthDays(currentDate);
    }
  }, [viewType, currentDate]);

  // Group assignments by date
  const assignmentsByDate = useMemo(() => {
    const map = new Map<string, any[]>();
    calendarDays.forEach((day) => {
      const dayKey = formatCalendarDate(day, 'yyyy-MM-dd');
      const dayAssignments = getAssignmentsForDate(assignments, day);
      if (dayAssignments.length > 0) {
        map.set(dayKey, dayAssignments);
      }
    });
    return map;
  }, [calendarDays, assignments]);

  // Get unique students for color mapping
  const studentColors = useMemo(() => {
    const colors = new Map<string, string>();
    assignments.forEach((assignment) => {
      if (!colors.has(assignment.studentId)) {
        colors.set(assignment.studentId, getStudentColor(assignment.studentId));
      }
    });
    return colors;
  }, [assignments]);

  // Handle navigation
  const handlePrev = useCallback(() => {
    let newDate: Date;
    switch (viewType) {
      case 'monthly':
        newDate = navigateMonth(currentDate, 'prev');
        break;
      case 'weekly':
        newDate = navigateWeek(currentDate, 'prev');
        break;
      case 'daily':
        newDate = navigateDay(currentDate, 'prev');
        break;
      default:
        newDate = currentDate;
    }
    setCurrentDate(newDate);
    if (onDateChange) {
      onDateChange(newDate);
    }
  }, [currentDate, viewType, onDateChange]);

  const handleNext = useCallback(() => {
    let newDate: Date;
    switch (viewType) {
      case 'monthly':
        newDate = navigateMonth(currentDate, 'next');
        break;
      case 'weekly':
        newDate = navigateWeek(currentDate, 'next');
        break;
      case 'daily':
        newDate = navigateDay(currentDate, 'next');
        break;
      default:
        newDate = currentDate;
    }
    setCurrentDate(newDate);
    if (onDateChange) {
      onDateChange(newDate);
    }
  }, [currentDate, viewType, onDateChange]);

  const handleToday = useCallback(() => {
    const today = new Date();
    setCurrentDate(today);
    if (onDateChange) {
      onDateChange(today);
    }
  }, [onDateChange]);

  // Handle day click
  const handleDayClick = useCallback((day: Date) => {
    setSelectedDay(day);
    setDailyDetailOpen(true);
  }, []);

  // Handle assignment hover
  const handleAssignmentHover = useCallback((assignment: any, event: React.MouseEvent) => {
    setHoveredAssignment(assignment);
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltipPosition({
      x: rect.left + rect.width / 2,
      y: rect.top - 10,
    });
  }, []);

  const handleAssignmentLeave = useCallback(() => {
    setHoveredAssignment(null);
    setTooltipPosition(null);
  }, []);

  // Handle assignment click
  const handleAssignmentClick = useCallback((assignment: any, event: React.MouseEvent) => {
    event.stopPropagation();
    if (onAssignmentClick) {
      onAssignmentClick(assignment);
    }
  }, [onAssignmentClick]);

  // Get assignments for selected day
  const selectedDayAssignments = useMemo(() => {
    if (!selectedDay) return [];
    return getAssignmentsForDate(assignments, selectedDay);
  }, [selectedDay, assignments]);

  // Render monthly view
  const renderMonthlyView = () => {
    const weekDays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    const weeks: Date[][] = [];
    let currentWeek: Date[] = [];

    calendarDays.forEach((day, index) => {
      currentWeek.push(day);
      if (currentWeek.length === 7 || index === calendarDays.length - 1) {
        weeks.push([...currentWeek]);
        currentWeek = [];
      }
    });

    return (
      <div className="w-full">
        {/* Week day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center text-xs font-semibold text-muted-foreground py-2 hidden sm:block"
            >
              {day}
            </div>
          ))}
          {/* Mobile: Show abbreviated headers */}
          <div className="grid grid-cols-7 gap-1 mb-2 sm:hidden">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, idx) => (
              <div
                key={idx}
                className="text-center text-xs font-semibold text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}
          </div>
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, index) => {
            const dayKey = formatCalendarDate(day, 'yyyy-MM-dd');
            const dayAssignments = assignmentsByDate.get(dayKey) || [];
            const isCurrentMonthDay = isCurrentMonth(day, currentDate);
            const isTodayDate = isToday(day);

            return (
              <div
                key={index}
                onClick={() => handleDayClick(day)}
                className={`
                  min-h-[80px] sm:min-h-[100px] border border-border rounded p-1 sm:p-2
                  cursor-pointer hover:bg-muted/50 transition-colors
                  ${!isCurrentMonthDay ? 'opacity-40' : ''}
                  ${isTodayDate ? 'ring-2 ring-ring bg-accent' : ''}
                `}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`
                      text-xs sm:text-sm font-medium
                      ${isTodayDate ? 'text-primary' : 'text-foreground'}
                    `}
                  >
                    {formatCalendarDate(day, 'd')}
                  </span>
                </div>

                {/* Assignment indicators */}
                <div className="space-y-0.5 sm:space-y-1">
                  {dayAssignments.slice(0, 2).map((assignment) => {
                    // Check if assignment is past
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const endDate = new Date(assignment.endDate);
                    endDate.setHours(0, 0, 0, 0);
                    const isPast = endDate < today;
                    const color = studentColors.get(assignment.studentId) || '#3B82F6';
                    return (
                      <div
                        key={assignment.id}
                        className={`text-[10px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded truncate ${
                          isPast ? 'opacity-50 bg-muted-foreground/20 text-muted-foreground' : ''
                        }`}
                        style={isPast ? {} : { backgroundColor: color + '40', color: color }}
                        onMouseEnter={(e) => handleAssignmentHover(assignment, e)}
                        onMouseLeave={handleAssignmentLeave}
                        onClick={(e) => handleAssignmentClick(assignment, e)}
                      >
                        <span className="hidden sm:inline">{assignment.topic.name}</span>
                        <span className="sm:hidden">•</span>
                        {isPast && <span className="ml-1 text-[8px]">(Geçmiş)</span>}
                      </div>
                    );
                  })}
                  {dayAssignments.length > 2 && (
                    <div className="text-[10px] sm:text-xs text-muted-foreground px-1 sm:px-1.5">
                      +{dayAssignments.length - 2}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Render weekly view
  const renderWeeklyView = () => {
    const weekDays = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
    const weekDaysShort = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

    return (
      <div className="w-full">
        {/* Week day headers - Desktop */}
        <div className="hidden sm:grid grid-cols-7 gap-2 mb-2">
          {weekDays.map((day, index) => {
            const calendarDay = calendarDays[index];
            const dayKey = formatCalendarDate(calendarDay, 'yyyy-MM-dd');
            const dayAssignments = assignmentsByDate.get(dayKey) || [];
            const isTodayDate = isToday(calendarDay);

            return (
              <div
                key={index}
                className={`
                  border border-border rounded p-3
                  ${isTodayDate ? 'ring-2 ring-ring bg-accent' : ''}
                `}
              >
                <div className="text-center mb-2">
                  <div className="text-xs text-muted-foreground">{day}</div>
                  <div
                    className={`
                      text-lg font-semibold mt-1
                      ${isTodayDate ? 'text-primary' : 'text-foreground'}
                    `}
                  >
                    {formatCalendarDate(calendarDay, 'd')}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatCalendarDate(calendarDay, 'MMM')}
                  </div>
                </div>

                {/* Assignments */}
                <div className="space-y-2">
                  {dayAssignments.map((assignment) => {
                    // Check if assignment is past
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const endDate = new Date(assignment.endDate);
                    endDate.setHours(0, 0, 0, 0);
                    const isPast = endDate < today;
                    const color = studentColors.get(assignment.studentId) || '#3B82F6';
                    return (
                      <div
                        key={assignment.id}
                        className={`text-xs p-2 rounded border ${
                          isPast ? 'opacity-50 border-border bg-muted' : ''
                        }`}
                        style={isPast ? {} : { borderColor: color, backgroundColor: color + '20' }}
                        onMouseEnter={(e) => handleAssignmentHover(assignment, e)}
                        onMouseLeave={handleAssignmentLeave}
                        onClick={(e) => handleAssignmentClick(assignment, e)}
                      >
                        <div className="font-medium" style={isPast ? { color: '#6B7280' } : { color }}>
                          {assignment.student.username}
                          {isPast && <span className="ml-2 text-[10px] text-muted-foreground">(Geçmiş)</span>}
                        </div>
                        <div className="text-foreground/80 mt-1">
                          {assignment.topic.name}
                        </div>
                        <div className="text-muted-foreground mt-1">
                          {assignment.questionCount} soru
                        </div>
                      </div>
                    );
                  })}
                  {dayAssignments.length === 0 && (
                    <div className="text-xs text-muted-foreground text-center py-4">
                      Ödev yok
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mobile: Single column scrollable */}
        <div className="sm:hidden space-y-4">
          {calendarDays.map((calendarDay, index) => {
            const dayKey = formatCalendarDate(calendarDay, 'yyyy-MM-dd');
            const dayAssignments = assignmentsByDate.get(dayKey) || [];
            const isTodayDate = isToday(calendarDay);

            return (
              <div
                key={index}
                onClick={() => handleDayClick(calendarDay)}
                className={`
                  border border-border rounded-xl p-4
                  cursor-pointer hover:bg-muted/50 transition-colors
                  ${isTodayDate ? 'ring-2 ring-ring bg-accent' : ''}
                `}
              >
                <div className="text-center mb-3">
                  <div className="text-sm text-muted-foreground">{weekDaysShort[index]}</div>
                  <div
                    className={`
                      text-xl font-semibold mt-1
                      ${isTodayDate ? 'text-primary' : 'text-foreground'}
                    `}
                  >
                    {formatCalendarDate(calendarDay, 'd')}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatCalendarDate(calendarDay, 'MMM yyyy')}
                  </div>
                </div>

                {/* Assignments */}
                <div className="space-y-2">
                  {dayAssignments.map((assignment) => {
                    // Check if assignment is past
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const endDate = new Date(assignment.endDate);
                    endDate.setHours(0, 0, 0, 0);
                    const isPast = endDate < today;
                    const color = studentColors.get(assignment.studentId) || '#3B82F6';
                    return (
                      <div
                        key={assignment.id}
                        className={`text-sm p-3 rounded border ${
                          isPast ? 'opacity-50 border-border bg-muted' : ''
                        }`}
                        style={isPast ? {} : { borderColor: color, backgroundColor: color + '20' }}
                        onClick={(e) => handleAssignmentClick(assignment, e)}
                      >
                        <div className="font-medium" style={isPast ? { color: '#6B7280' } : { color }}>
                          {assignment.student.username}
                          {isPast && <span className="ml-2 text-xs text-muted-foreground">(Geçmiş)</span>}
                        </div>
                        <div className="text-foreground/80 mt-1">
                          {assignment.topic.name}
                        </div>
                        <div className="text-muted-foreground mt-1">
                          {assignment.questionCount} soru
                        </div>
                      </div>
                    );
                  })}
                  {dayAssignments.length === 0 && (
                    <div className="text-sm text-muted-foreground text-center py-4">
                      Ödev yok
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Render daily view
  const renderDailyView = () => {
    const day = calendarDays[0];
    const dayKey = formatCalendarDate(day, 'yyyy-MM-dd');
    const dayAssignments = assignmentsByDate.get(dayKey) || [];
    const isTodayDate = isToday(day);

    return (
      <div className="w-full">
        <div
          className={`
            border border-border rounded-xl p-6
            ${isTodayDate ? 'ring-2 ring-ring bg-accent' : ''}
          `}
        >
          <div className="text-center mb-6">
            <div className="text-2xl font-bold text-foreground">
              {formatCalendarDate(day, 'd MMMM yyyy, EEEE')}
            </div>
            {isTodayDate && (
              <div className="text-sm text-primary mt-1">Bugün</div>
            )}
          </div>

          {/* Assignments */}
          <div className="space-y-3">
            {dayAssignments.map((assignment) => {
              // Check if assignment is past
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const endDate = new Date(assignment.endDate);
              endDate.setHours(0, 0, 0, 0);
              const isPast = endDate < today;
              const color = studentColors.get(assignment.studentId) || '#3B82F6';
              return (
                <div
                  key={assignment.id}
                  className={`p-4 rounded-xl border-2 cursor-pointer hover:shadow-md transition-shadow ${
                    isPast ? 'opacity-50 border-border bg-muted/50' : ''
                  }`}
                  style={isPast ? {} : { borderColor: color }}
                  onMouseEnter={(e) => handleAssignmentHover(assignment, e)}
                  onMouseLeave={handleAssignmentLeave}
                  onClick={(e) => handleAssignmentClick(assignment, e)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-semibold text-foreground">
                          {assignment.student.username}
                          {isPast && <span className="ml-2 text-xs text-muted-foreground">(Geçmiş)</span>}
                        </span>
                      </div>
                      <div className="text-lg font-medium text-foreground mb-1">
                        {assignment.topic.name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {assignment.topic.lesson.name}
                      </div>
                      <div className="mt-2 flex gap-4 text-sm text-muted-foreground">
                        <span>{assignment.questionCount} soru</span>
                        <span>{assignment.dailyTarget} soru/gün</span>
                        {assignment.examMode && (
                          <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded text-xs">
                            Sınav Modu
                          </span>
                        )}
                        {isPast && (
                          <span className="px-2 py-0.5 bg-muted text-muted-foreground rounded text-xs">
                            Geçmiş Ödev
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {dayAssignments.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                Bu gün için ödev yok
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Get current period label
  const getPeriodLabel = () => {
    switch (viewType) {
      case 'monthly':
        return formatCalendarDate(currentDate, 'MMMM yyyy');
      case 'weekly':
        const weekStart = calendarDays[0];
        const weekEnd = calendarDays[calendarDays.length - 1];
        return `${formatCalendarDate(weekStart, 'd MMM')} - ${formatCalendarDate(weekEnd, 'd MMM yyyy')}`;
      case 'daily':
        return formatCalendarDate(currentDate, 'd MMMM yyyy, EEEE');
      default:
        return '';
    }
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mb-4 rounded-lg border bg-card p-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium hidden sm:inline">Görünüm:</span>
          <Button
            onClick={() => onViewTypeChange?.('monthly')}
            size="sm"
            variant={viewType === 'monthly' ? 'default' : 'ghost'}
          >
            Aylık
          </Button>
          <Button
            onClick={() => onViewTypeChange?.('weekly')}
            size="sm"
            variant={viewType === 'weekly' ? 'default' : 'ghost'}
          >
            Haftalık
          </Button>
          <Button
            onClick={() => onViewTypeChange?.('daily')}
            size="sm"
            variant={viewType === 'daily' ? 'default' : 'ghost'}
          >
            Günlük
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end">
          <Button
            onClick={handlePrev}
            variant="outline"
            size="sm"
            aria-label="Önceki"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            onClick={handleToday}
            variant="outline"
            size="sm"
          >
            Bugün
          </Button>
          <span className="text-xs sm:text-sm font-medium text-foreground/80 min-w-[150px] sm:min-w-[200px] text-center">
            {getPeriodLabel()}
          </span>
          <Button
            onClick={handleNext}
            variant="outline"
            size="sm"
            aria-label="Sonraki"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Calendar content */}
      <div className="flex-1 overflow-auto">
        {viewType === 'monthly' && renderMonthlyView()}
        {viewType === 'weekly' && renderWeeklyView()}
        {viewType === 'daily' && renderDailyView()}
      </div>

      {/* Tooltip */}
      {hoveredAssignment && tooltipPosition && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: `${tooltipPosition.x}px`,
            top: `${tooltipPosition.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <AssignmentDetailTooltip
            assignment={hoveredAssignment}
            position={{ x: 0, y: 0 }}
          />
        </div>
      )}

      {/* Daily detail modal */}
      <Dialog
        open={dailyDetailOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDailyDetailOpen(false);
            setSelectedDay(null);
          }
        }}
      >
        <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {selectedDay ? formatCalendarDate(selectedDay, 'd MMMM yyyy, EEEE') : 'Günlük Ayrıntılar'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {selectedDayAssignments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Bu gün için ödev yok
            </div>
          ) : (
            selectedDayAssignments.map((assignment) => {
              const color = studentColors.get(assignment.studentId) || '#3B82F6';
              const startDate = new Date(assignment.startDate);
              const endDate = new Date(assignment.endDate);
              return (
                <div
                  key={assignment.id}
                  className="p-4 rounded-xl border-2"
                  style={{ borderColor: color }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-semibold text-foreground">
                          {assignment.student.username}
                        </span>
                      </div>
                      <div className="text-lg font-medium text-foreground mb-1">
                        {assignment.topic.name}
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        {assignment.topic.lesson.name}
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">Başlangıç:</span>{' '}
                          {startDate.toLocaleDateString('tr-TR', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        <div>
                          <span className="font-medium">Bitiş:</span>{' '}
                          {endDate.toLocaleDateString('tr-TR', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        <div>
                          <span className="font-medium">Sorular:</span> {assignment.questionCount}
                        </div>
                        <div>
                          <span className="font-medium">Günlük Hedef:</span> {assignment.dailyTarget}
                        </div>
                      </div>
                      {assignment.examMode && (
                        <div className="mt-2">
                          <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 rounded text-xs">
                            Sınav Modu
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Kapat</Button>
          </DialogClose>
        </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

