import moment from 'moment-timezone';

export function generateSlotsForDate(date: string, settings: { timezone: string; working_hours_start: number; working_hours_end: number; consultation_duration: number; }) {
    const timezone = settings.timezone;
    const slots: Array<{ date: string; start_time: string; end_time: string; }> = [];
    const startTime = moment.tz(date, timezone).hour(settings.working_hours_start).minute(0);
    const endTime = moment.tz(date, timezone).hour(settings.working_hours_end).minute(0);
    while (startTime.isBefore(endTime)) {
        const slotEnd = startTime.clone().add(settings.consultation_duration, 'minutes');
        if (slotEnd.isAfter(endTime)) break;
        slots.push({
            date: startTime.format('YYYY-MM-DD'),
            start_time: startTime.format('HH:mm'),
            end_time: slotEnd.format('HH:mm')
        });
        startTime.add(settings.consultation_duration, 'minutes');
    }
    return slots;
}


