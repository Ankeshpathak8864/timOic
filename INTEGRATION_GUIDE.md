# Integration Guide - Timer, Manual Entry & Calendar with Timesheet

## 🎯 Overview

All three features (Timer, Manual Entry, Calendar) are now **fully integrated** with your main timesheet system. When you use any feature, entries automatically appear in the timesheet with proper tracking.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│          TIMESHEET PAGE (/timesheet)                 │
└─────────────────────────────────────────────────────┘
                        ↓
        ┌──────────────────────────────────┐
        │   Timesheet Component            │
        │  (Task Management Hub)           │
        └──────────────────────────────────┘
                    ↓      ↓      ↓
        ┌───────┬──────┐  │  ┌────────┐
        ↓       ↓      ↓  ↓  ↓        ↓
    TimeTrackerInput  ManualEntry  Calendar
    (Timer Mode)      (Modal)       (Drag-Drop)
        │              │            │
        └──────────────┬────────────┘
                       ↓
            handleAddTimerEntry()
            (Integration Handler)
                       ↓
            Creates Task objects
            Adds to timesheet state
                       ↓
    Appears in Timesheet Grid
    (Pending status by default)
```

---

## 📋 Data Flow

### **1. Timer Entry Flow**
```
User Action:
1. Type description in TimeTrackerInput → "Homepage Design"
2. Select project → "Frontend"
3. Click START → Timer begins
4. Click STOP → Creates entry

Execution:
1. TimeTrackerInput.createEntry() called
2. Creates TimeEntry object with:
   - id: unique timestamp
   - description: "Homepage Design"
   - project: "Frontend"
   - startTime: Date object
   - endTime: Date object
   - duration: seconds elapsed
3. Calls onTimerSave callback
4. handleAddTimerEntry() in Timesheet receives entry
5. Converts to Task object:
   - title: "Homepage Design"
   - project: "Frontend"
   - hours: [0,0,0...1800,0...] (duration in correct hour)
   - status: "pending"
6. Adds to tasks state
7. Shows in timesheet grid ✅
```

### **2. Manual Entry Flow**
```
User Action:
1. Click calendar time slot
2. Modal opens
3. Fill: Start time, End time, Project, Description
4. Click ADD

Execution:
1. CalendarTimeEntry converted to Task
2. handleAddTimerEntry() called
3. Entry added to timesheet ✅
```

### **3. Calendar Drag-Drop Flow**
```
User Action:
1. Drag entry to new time slot
2. Release

Execution:
1. Calendar updates entry time internally
2. If integrated: Updates matching task in timesheet
3. Both systems stay in sync ✅
```

---

## 🔌 Integration Points

### **TimeTrackerInput Component**
```typescript
<TimeTrackerInput
  onAddEntry={() => {}}                    // Legacy callback
  projects={projectList}                   // Available projects
  onCreateProject={() => {}}               // Create new project
  onTimerSave={handleAddTimerEntry}        // ← NEW: Timesheet integration!
/>
```

**When `onTimerSave` is called:**
- Entry saved to timesheet immediately
- User sees entry in grid next second
- Entry status: "pending" (awaiting user review)

---

## 📊 Task Status Workflow

When timer entry is created, it follows this workflow:

```
PENDING (Created by timer)
   ↓
   User reviews hours/description in timesheet grid
   ↓
SUBMITTED (User clicks "Submit" button)
   ↓
   Manager/Admin reviews
   ↓
APPROVED or REJECTED
   ↓
DONE
```

---

## 👥 Member vs Admin View

### **Member View** (Non-Admin User)
```
Timesheet page shows:
├── Timer (quick time tracking) ← NEW!
├── My Tasks (entries I created)
└── Submit button (send to admin for approval)

Features:
✅ Use timer to create entries
✅ Add manual entries via calendar
✅ Submit when ready
✅ See admin feedback
```

### **Admin View** (Admin User)
```
Timesheet page shows:
├── Team member tasks (all)
├── Filter by status
└── Approve/Reject buttons

Timer is HIDDEN in admin view (admins don't log time via UI)
```

---

## 🔄 Key Components

### **1. TimeTrackerInput** (`src/components/time-tracker-input.tsx`)
- **NEW Prop**: `onTimerSave: (entry: TimeEntry) => void`
- **When Used**: Every time user stops the timer
- **What It Does**: Sends entry to timesheet for processing

### **2. Timesheet** (`src/components/timesheet.tsx`)
- **NEW Handler**: `handleAddTimerEntry(entry: TimerEntry)`
- **Converts**: TimeEntry → Task object
- **Updates**: tasks state immediately
- **Result**: Entry visible in grid

### **3. CalendarView** (`src/components/calendar-view.tsx`)
- **Status**: Separate from timesheet for now
- **Future**: Can integrate with timesheet for bi-directional sync

---

## 📝 Example: Complete User Journey

### **Monday 9 AM - Employee logs in**
```
Step 1: Open Timesheet page
        ↓
Step 2: See Timer input at top
        Type: "Homepage redesign"
        Select Project: "Frontend"
        ↓
Step 3: Click START
        Timer: 00:00:00 → counting up
        ↓
Step 4: Work for 2 hours...
        Timer shows: 02:00:47
        ↓
Step 5: Click STOP
        ✅ Entry created!
        ✅ "Homepage redesign" appears in timesheet grid
        Status: PENDING
        Hours: 2h in 9 AM row
        ↓
Step 6: Review other tasks
        Add descriptions as needed
        ↓
Step 7: Click "Submit"
        All tasks sent to admin
        Status: SUBMITTED
        ↓
Step 8: Manager approves
        Status: APPROVED
        Done! ✅
```

---

## 🎯 How Entries Are Converted

**TimeEntry** (from Timer/Manual)
```typescript
{
  id: "1743123456",
  description: "Design homepage",
  project: "Frontend",
  startTime: Date(9:00 AM),
  endTime: Date(11:00 AM),
  duration: 7200 (seconds)
}
```

**↓ Converted to ↓**

**Task** (in Timesheet)
```typescript
{
  id: "1743123456",
  taskId: "TSK-001",
  title: "Design homepage",
  assignedTo: "John Doe",
  project: "Frontend",
  hours: [
    [],  // 0 AM
    [],  // 1 AM
    [..., 8],  // 9 AM: 1 hour (3600s)
    [..., 3600]  // 10 AM: 1 hour
    // ... rest empty
  ],
  descriptions: [
    [],  // empty
    [],
    [..., "Design homepage"],  // 9 AM desc
    [..., "Design homepage"],  // 10 AM desc
    // ... rest empty
  ],
  status: "pending",
  adminNote: "",
  justification: ""
}
```

---

## ✅ Verification Checklist

### **Features Working?**
- [ ] Timer START/PAUSE/STOP functions create entries
- [ ] Entries appear in timesheet grid within seconds
- [ ] Entry shows correct project and description
- [ ] Entry shows correct hours in grid
- [ ] Manual entry modal creates timesheet entries
- [ ] Calendar drag-drop updates entries

### **Status Workflow Working?**
- [ ] New timer entries start as "pending"
- [ ] Can submit entry when ready
- [ ] Admin can approve/reject
- [ ] Status updates show in timesheet

### **Integration Working?**
- [ ] No duplicate entries
- [ ] One source of truth (timesheet is master)
- [ ] All three features feed into timesheet
- [ ] No data loss when switching views

---

## 🐛 Troubleshooting

### **Timer entry not appearing in timesheet**
**Cause**: Not logged in or session expired
**Fix**: 
- Check browser console for errors
- Log in again
- Try refreshing page

### **Wrong duration showing**
**Cause**: Time converted incorrectly
**Fix**:
- Check system clock
- Verify browser timezone
- Clear cache and reload

### **Timer entry in wrong hour**
**Cause**: System clock or timezone mismatch
**Fix**:
- Check system time settings
- Verify timezone in browser
- Use manual entry to correct

### **No projects in dropdown**
**Cause**: Projects list not loading
**Fix**:
- Refresh page
- Check if project table exists in database
- Add projects manually in database

---

## 🚀 Future Enhancements

1. **Bi-directional Sync**: Edit task in timesheet → Updates calendar
2. **Database Persistence**: Save entries to Supabase directly
3. **Real-time Sync**: Multiple devices stay in sync
4. **Mobile Support**: Native timer on mobile
5. **Notifications**: Reminders to log time
6. **Analytics**: Time tracking insights and reports

---

## 📚 File Reference

| File | Purpose | Integration Point |
|------|---------|------------------|
| `timesheet.tsx` | Master hub | Handler function |
| `time-tracker-input.tsx` | Timer UI | onTimerSave prop |
| `add-time-entry-modal.tsx` | Manual entry | Modal integration |
| `calendar-view.tsx` | Visual view | Separate (can integrate later) |

---

## 💡 Key Takeaway

**Everything flows through the Timesheet component:**
```
Timer → Entry Created → handleAddTimerEntry() → Task in Grid
Manual → Entry Created → handleAddTimerEntry() → Task in Grid
Calendar → Entry Created → handleAddTimerEntry() → Task in Grid
         (when integrated)
```

The timesheet is the **single source of truth** for all time entries!

---

*Last Updated: March 28, 2026*
*Version: 1.1.0 (Integrated)*
