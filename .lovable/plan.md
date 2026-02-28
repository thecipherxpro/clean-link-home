
# Add Tabbed Content (Details | Receipt | Tasks) to Provider Active Job

## Overview

Below the map on the Provider Active Job page, add a 3-tab section using the existing Radix `Tabs` component. The tabs organize job information into **Details** (address, property info, schedule), **Receipt** (price breakdown, time breakdown), and **Tasks** (a checklist of cleaning tasks the provider should complete).

## Tab Content

### Tab 1: Details
Move existing booking details here:
- Full address (street, city, postal code, state/province, country)
- Property type (apartment/house) and number of bedrooms
- Scheduled date and time
- Customer notes/instructions
- On-site contact info (if address `is_self = false`)

### Tab 2: Receipt
Move the time/price breakdown here:
- Package name and base time
- Each extra service with its time
- Approved extra time (if any)
- Total time and total price
- This replaces the inline time breakdown currently inside the timer card

### Tab 3: Tasks
A dynamic checklist generated from the booking's property type, bedroom count, and selected extras:

**Base tasks (all properties include):**
- Dust surfaces
- Vacuum all floors
- Clean kitchen
- Clean living room
- Clean bathroom/washroom(s)
- Clean bedroom(s) -- one task per bedroom (e.g., "Clean Bedroom 1", "Clean Bedroom 2")

**Extra tasks (from booking extras):**
- One checkbox per selected extra (e.g., "Drawer Cleaning", "Window Cleaning", "Storage Cleaning", "Blinds Cleaning")

Tasks are stored in local component state (not database) as a simple checked/unchecked list. This is a provider-side productivity aid, not persisted.

## Technical Changes

### File: `src/pages/provider/ProviderActiveJob.tsx`

1. Import `Tabs, TabsList, TabsTrigger, TabsContent` from `@/components/ui/tabs`
2. Import `Checkbox` from `@/components/ui/checkbox`
3. Add `checkedTasks` state: `Record<string, boolean>` tracking which tasks are checked
4. Add `buildTaskList()` function that generates task items based on:
   - `booking.addresses.num_bedrooms` (need to add to the select query and `BookingFull` interface)
   - `booking.addresses.property_type` (add to query)
   - `booking.extras` array
5. Update the Supabase select query to also fetch `num_bedrooms` and `property_type` from addresses
6. Replace the section below the map with a `<Tabs>` component containing three tabs
7. Move the timer section and action buttons above the tabs (they stay as-is)
8. The timer card is simplified -- time breakdown moves to the Receipt tab

### Updated `BookingFull` interface
Add to the `addresses` sub-type:
- `num_bedrooms?: number`
- `property_type?: string`

### Task generation logic (EN/PT bilingual)

```text
buildTaskList():
  tasks = []
  // Base tasks for all properties
  tasks.push("Dust all surfaces" / "Limpar superfícies")
  tasks.push("Vacuum all floors" / "Aspirar todos os pisos")
  tasks.push("Clean kitchen" / "Limpar cozinha")
  tasks.push("Clean living room" / "Limpar sala")
  tasks.push("Clean bathroom" / "Limpar casa de banho")
  
  // Per-bedroom tasks
  for i in 1..num_bedrooms:
    tasks.push("Clean Bedroom {i}" / "Limpar Quarto {i}")
  
  // Extra service tasks from booking.extras
  for extra in extras:
    tasks.push(extra.name)
  
  return tasks
```

### Layout restructure (below the map)

```text
[Status Stepper]
[Customer Card]
[Action Buttons: Directions | Call]
[Map]
[Tabs: Details | Receipt | Tasks]     <-- NEW
[Timer Section]                        <-- stays below tabs when job_started
[Next Action Button]
[Completed Banner]
```

No database changes needed. All data already exists in the booking query -- just need to expand the select to include `num_bedrooms` and `property_type` from addresses.
