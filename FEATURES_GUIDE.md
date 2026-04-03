# Timesheet Features Implementation Guide

## Overview
This document details the three integrated features added to your timesheet application:
1. **One-Click Timer** - For tracking time in real-time
2. **Manual Time Entry** - For logging past work sessions
3. **Calendar View with Drag-Drop** - For visual time management

---

## 1. One-Click Timer ⏱️

### Features
- **START/STOP/PAUSE/RESUME**: Control timer with intuitive buttons
- **Visual Feedback**: Animated timer display with color changes based on state
- **Pause Functionality**: Pause timer and resume later without losing elapsed time
- **Reset Option**: Clear the timer when paused
- **Auto-save on STOP**: Automatically creates a time entry when stopped
- **Project Selection**: Select project before creating entry
- **Description**: Add description of work being tracked

### UI Components
- **Timer Display**: Large, animated time display (HH:MM:SS format)
- **State Indicators**: Color coding:
  - **Green** (START button) - Idle state
  - **Yellow** (PAUSE button) - Running state
  - **Gray** (RESET button) - Paused state
- **Action Buttons**: START → PAUSE/STOP → RESUME/RESET/SAVE

### How to Use
1. Type description of work in the input field
2. Select a project from the dropdown
3. Click **START** to begin timing
4. Click **PAUSE** to temporarily stop (timer stays visible)
5. Click **RESUME** to continue from where you paused
6. Click **RESET** to clear the timer (when paused)
7. Click **STOP** to save the entry to your timesheet

### Implementation Details
- Located in: `src/components/time-tracker-input.tsx`
- State management: React hooks (useState, useRef, useEffect)
- Timer updates every 100ms for smooth display
- Pause state preserved across component lifecycle

---

## 2. Manual Time Entry 📝

### Features
- **Date/Time Selection**: Pick exact date and time for entries
- **Duration Calculator**: Automatic calculation based on start/end times
- **Time Validation**: Ensures end time is after start time
- **Error Messages**: Clear feedback on validation errors
- **Keyboard Shortcuts**:
  - **Ctrl+Enter**: Submit the form
  - **Esc**: Close the modal
- **Keyboard Hints**: Display shortcut info in footer
- **Form Validation**: Required fields highlighted in red
- **Billable Toggle**: Mark entries as billable or not
- **Tags Support**: Add custom tags to entries
- **Auto-project Assignment**: Project field is required

### Fields
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| Duration | Display | No | Auto-calculated from times |
| Start Time | Time | Yes | HH:MM format |
| End Time | Time | Yes | Must be after start time |
| Date | Date | Yes | Calendar picker available |
| Description | Text | No | What you worked on |
| Project | Dropdown | **Yes** | Must select a project |
| Tags | Text | No | Space-separated tags |
| Billable | Checkbox | No | Default: unchecked |

### How to Use
1. Click on a calendar cell to open the modal
2. Adjust date if needed (click calendar icon)
3. Set start time using the time picker
4. Set end time (duration auto-calculates)
5. Fill in description (optional)
6. **Select a project** (required)
7. Add tags if needed (optional)
8. Check "Billable" if applicable
9. Press **Ctrl+Enter** or click **ADD**

### Error Handling
- **Time Error**: "End time must be after start time"
- **Project Error**: "Project is required"
- Visual error indicators with red borders on invalid fields
- Error messages clear when you start correcting input

### Implementation Details
- Located in: `src/components/add-time-entry-modal.tsx`
- Validation on submit prevents invalid data
- Keyboard event listeners for shortcuts
- Dynamic error state management

---

## 3. Calendar View with Drag-Drop 📅

### Features
- **Week & Day Views**: Toggle between different time perspectives
- **Drag to Move**: Drag entries between time slots and days
- **Visual Feedback**: Entries fade during drag for clear visual feedback
- **Drop Zones**: Hover effect shows drop zones
- **Duration Preserved**: Dragged entries maintain their duration
- **Quick Delete**: Click entry, then click delete button
- **Time Grid**: 24-hour time grid with hourly slots
- **Day Totals**: Shows total hours worked per day

### Views
- **Week View**: Shows Monday-Sunday (7 days) or Mon-Fri (5 days with "working days only")
- **Day View**: Single day detailed view
- **Working Days Only**: Toggle in settings to show only Mon-Fri

### How to Use

#### Viewing
1. Switch between **Week** and **Day** view using tabs
2. Use arrow buttons to navigate through dates
3. Click on calendar icon to jump to specific date
4. Use settings to toggle working days only

#### Moving Entries (Drag-Drop)
1. Click and hold on an entry block
2. Drag to the desired time slot and day
3. Release to drop - entry moves to new time with preserved duration
4. Entry color persists based on project

#### Deleting Entries
1. Click on an entry to select it
2. A popup appears above the entry
3. Click the trash icon to delete

#### Adding Entries
1. Click on any empty time slot
2. Modal opens with pre-filled date and hour
3. Fill in the details and submit

### Visual Elements
- **Entry Blocks**: Color-coded by project
- **Hour Labels**: Left side shows time (00:00 - 23:00)
- **Day Headers**: Shows day name, date, and total hours
- **Today Highlight**: Light blue background for current day
- **Drag Cursor**: Changes to move cursor while dragging

### Implementation Details
- Located in: `src/components/calendar-view.tsx`
- Uses HTML5 Drag and Drop API (no external library)
- Drag state management for visual feedback
- Drop handler updates entry date and time
- Duration calculation preserved automatically

---

## Integration Summary

### Data Flow
```
Timer/Manual Entry
       ↓
TimeEntry Object
       ↓
Calendar Entry
       ↓
Display in Calendar Grid
       ↓
Modify via Drag-Drop
       ↓
Update Timesheet
```

### Shared Components
- **AddTimeEntryModal**: Used by calendar grid for quick add
- **TimeTrackerInput**: Timer and manual entry modes
- **CalendarView**: Displays and manages entries

### State Management
- Entries stored in component state
- Updates automatically trigger re-renders
- No external state management needed (can integrate with Redux/Zustand later)

---

## Keyboard Shortcuts

| Shortcut | Action | Component |
|----------|--------|-----------|
| **Ctrl+Enter** | Submit time entry form | AddTimeEntryModal |
| **Esc** | Close time entry modal | AddTimeEntryModal |

---

## Browser Compatibility

### Supported Features
- ✅ Drag and Drop (HTML5 standard)
- ✅ Date/Time input elements
- ✅ CSS Grid and Flexbox
- ✅ React 18+

### Tested On
- Chrome 120+
- Firefox 121+
- Safari 17+
- Edge 120+

---

## Customization Tips

### Change Timer Colors
Edit `time-tracker-input.tsx`:
```typescript
// Change color schemes in button className
className="bg-green-500 hover:bg-green-600"  // Customize colors here
```

### Add More Projects
In `calendar-view.tsx`:
```typescript
const [projects] = useState<string[]>([
    "demo", "project-1", "clockify-clone", "design", "meeting",
    // Add more projects here
]);
```

### Adjust Grid Hours
In `calendar-view.tsx`:
```typescript
const hours = useMemo(
    () => Array.from({ length: 24 }, (_, i) => i),  // Change 24 to show different hours
    [],
);
```

---

## Troubleshooting

### Timer won't start
- Ensure project is selected
- Check browser console for errors
- Clear browser cache if persistent

### Drag-drop not working
- Ensure you're using a modern browser
- Try refreshing the page
- Check if JavaScript is enabled

### Modal won't close
- Try pressing Escape key
- Click outside the modal
- Check console for errors

### Time validation error
- Ensure end time is after start time
- Check if date is correct
- Time format should be HH:MM

---

## Future Enhancements

Potential features to add:
- [ ] Export timesheet to PDF/CSV
- [ ] Integration with Supabase database
- [ ] Real-time sync across devices
- [ ] Recurring time entries
- [ ] Billable rate calculation
- [ ] Team collaboration features
- [ ] Mobile app native support
- [ ] Analytics and reports

---

## Support

For issues or questions:
1. Check the browser console for error messages
2. Review this guide for the feature description
3. Test in an incognito/private window
4. Try clearing cache and reloading

---

*Last Updated: March 28, 2026*
*Version: 1.0.0*
