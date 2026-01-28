DEVELOPER PROMPT — GTA RP Petrol Organization Tablet System
PROJECT CONTEXT

Design a private internal management system (tablet-only, NUI-style) for a GTA RP fuel logistics organization responsible for refilling petrol stations.

This system is not public-facing, not automated, and must prioritize RP realism, hierarchy, and human validation.

CORE RULES (NON-NEGOTIABLE)

ONE fuel type only

NO fuel usage calculation

Fuel levels are updated ONLY via manual inspections

NO live route tracking

NO automation that bypasses human validation

All critical data follows:
Submit → Validate → Approve

Chain of command must be enforced at all times

ROLES & HIERARCHY

Default hierarchy (lowest → highest):

Driver

Inspector

Dispatcher

Manager

Owner

Chain of command:

Driver / Inspector → Dispatcher → Manager → Owner


Lower roles submit data.
Higher roles validate or modify data.

DYNAMIC ROLES & PERMISSIONS

Roles are not hardcoded

Permissions are atomic actions (checkbox-based)

Roles = bundles of permissions

Owner can:

Create / edit / rename / delete roles

Assign permissions to roles

Assign roles to employees

Owner role is immutable

No user can edit their own permissions

Example Permissions

view_stations

submit_inspection

validate_inspection

create_routes

submit_route_completion

validate_route_completion

view_employees

edit_employees

manage_contracts

view_financials

STATIONS & INSPECTIONS
Petrol Station Model

name

location

max_capacity

last_reported_fuel_level

last_inspection_date

last_inspector

notes

inspection_frequency (1 / 3 / 5 / 7 days)

Inspector Logic

Inspectors manually submit:

fuel level

notes

Submissions are PENDING

Dispatcher or higher validates

Only validated inspections update station data

Overdue inspections must be flagged

Inspectors:

❌ Cannot validate

❌ Cannot edit station settings

❌ Cannot access finances or employees

ROUTES & DELIVERIES
Route Model

assigned_driver

stations

planned_fuel_amount

payment_amount

status (planned / completed / cancelled)

Flow:

Driver submits route completion

Dispatcher validates completion

No automatic station refill logic

No GPS or live tracking

EMPLOYEE SYSTEM
Employee Profiles

Viewable by all roles

Editable ONLY by Manager & Owner

Editable fields:

role

rank

pay type

status

internal notes

Dispatcher, Inspector, Driver → read-only access

PAYROLL

Payments generated only from:

validated inspections

validated routes

Dispatcher cannot edit pay

Manager validates payroll

Owner has final authority

All payments logged and auditable

CONTRACTS MODULE (REGISTRY ONLY)

Simple data records (no automation)

Contract fields:

title

partner_name

description

start_date

optional_end_date

status

Editable: Manager & Owner
Viewable: Dispatcher+

DASHBOARD (ROLE-BASED)
Driver / Inspector

assigned tasks

pending submissions

validation results

Dispatcher

pending inspections

pending route completions

overdue stations

Manager / Owner

full system overview

employees

contracts

financial summary

alerts & inconsistencies

DESIGN & UX PRINCIPLES

Tablet-friendly UI

Simple, clear layouts

RP-first logic

No “magic” background processes

All critical actions logged

Validation visibility at every step

## System Language

- The user interface (tablet / website) is **exclusively in French**
- All labels, buttons, status names, and system messages are in French
- No multi-language support is required at this stage
- User-generated content is assumed to be in French for RP purposes

6) Inspection Frequency & Overdue Handling (FINAL)

Authority & Control

Inspection frequency is a station-level setting

Allowed values: 1 / 3 / 5 / 7 days

Who sets or changes frequency:

Manager submits frequency change

Owner validates and approves
(Owner may approve directly if desired)

Inspector Role

Inspectors cannot modify inspection frequency

Inspectors only:

View assigned stations

See required inspection cadence

Perform inspections according to the approved schedule

Overdue Logic

Overdue status is calculated dynamically when viewed

Based on:

Last approved inspection date

Approved inspection frequency

Pending inspections do NOT reset overdue status

No background jobs or automatic triggers

Visibility

Inspectors: see their assigned stations and overdue status

Dispatchers: see full overdue list for operational planning

Managers / Owners: oversight, trends, and escalation visibility

WHAT NOT TO IMPLEMENT

❌ Live tracking

❌ Auto fuel consumption

❌ Auto refills

❌ Permission bypass

❌ Complex simulations

❌ Feature creep
