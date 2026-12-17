---
name: Clinical Veterinary Precision
colors:
  surface: '#f7f9ff'
  surface-dim: '#d7dadf'
  surface-bright: '#f7f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f4f9'
  surface-container: '#ebeef3'
  surface-container-high: '#e5e8ee'
  surface-container-highest: '#e0e3e8'
  on-surface: '#181c20'
  on-surface-variant: '#43474f'
  inverse-surface: '#2d3135'
  inverse-on-surface: '#eef1f6'
  outline: '#737780'
  outline-variant: '#c3c6d1'
  surface-tint: '#3a5f94'
  primary: '#001e40'
  on-primary: '#ffffff'
  primary-container: '#003366'
  on-primary-container: '#799dd6'
  inverse-primary: '#a7c8ff'
  secondary: '#206393'
  on-secondary: '#ffffff'
  secondary-container: '#90c9ff'
  on-secondary-container: '#035584'
  tertiary: '#001e42'
  on-tertiary: '#ffffff'
  tertiary-container: '#003367'
  on-tertiary-container: '#569cff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d5e3ff'
  primary-fixed-dim: '#a7c8ff'
  on-primary-fixed: '#001b3c'
  on-primary-fixed-variant: '#1f477b'
  secondary-fixed: '#cee5ff'
  secondary-fixed-dim: '#96ccff'
  on-secondary-fixed: '#001d32'
  on-secondary-fixed-variant: '#004a75'
  tertiary-fixed: '#d6e3ff'
  tertiary-fixed-dim: '#a8c8ff'
  on-tertiary-fixed: '#001b3d'
  on-tertiary-fixed-variant: '#00468a'
  background: '#f7f9ff'
  on-background: '#181c20'
  surface-variant: '#e0e3e8'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 2rem
    fontWeight: '700'
    lineHeight: 2.5rem
  headline-lg:
    fontFamily: Inter
    fontSize: 1.5rem
    fontWeight: '600'
    lineHeight: 2rem
  headline-md:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: '600'
    lineHeight: 1.75rem
  headline-sm:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: '600'
    lineHeight: 1.5rem
  body-lg:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: '400'
    lineHeight: 1.75rem
  body-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.25rem
  body-sm:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1rem
  label-lg:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: '600'
    lineHeight: 1.25rem
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: '600'
    lineHeight: 1rem
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 0.6875rem
    fontWeight: '600'
    lineHeight: 0.875rem
    letterSpacing: 0.03em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-lg: 1.5rem
  margin: 1rem
  margin-lg: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system establishes an authoritative, reliable, and functional environment tailored for veterinary clinical management, patient records, and diagnostics. The operational atmosphere demands absolute clarity, zero visual ambiguity, and swift cognitive processing under high-stress clinical workflows.

The visual style is grounded in **Corporate & Clinical Modernism**:
- Unobtrusive and rigorous data density.
- High-contrast, WCAG AA compliant feedback states for life-critical statuses (vaccinations, urgent alerts, payment reconciliations, appointment queues).
- Structured architectural surfaces utilizing deep clinical navy `#003366` for spatial anchoring (fixed sidebar navigation and system toolbars), offset by an ultra-clean neutral backdrop.
- Restrained decoration: visual hierarchy is established strictly through precise typographical scales, standardized borders, and purposeful semantic color containers.

## Colors

The color architecture directly encodes veterinary operational states, interface framing, and readability constraints:

### Brand & Interface Structure
- **Primary (`#003366`)**: Anchor for core structural zones (fixed sidebars, top toolbars, primary CTAs). Text on primary is strictly `#FFFFFF`. Primary Hover is `#002A52`.
- **Primary Container (`#D9E4F5`)** & **On Primary Container (`#001C3D`)**: Tonal brand highlights, subtle badges, active table selections, and soft brand headers.
- **Accent / Focus (`#4682B4`)**: Interactive indicator for keyboard focus rings, active iconography, and emphasized keyline accents.

### Semantic Status Palette
- **Success (`#28A745`)**: Confirmed appointments, cleared payments, attended consultations, and up-to-date vaccine records.
  - Container: `#E2F2E7` | On Success Container: `#145C24`
- **Warning (`#B26A00`)**: Pending triages, overdue reminders, and expiring immunizations.
  - Container: `#F9EEDC` | On Warning Container: `#6B3F00`
- **Danger (`#DC3545`)**: Critical health warnings, cancellations, clinical record archive/deletion, and validation errors.
  - Container: `#FBEAEB` | On Danger Container: `#7A1120`
- **Info (`#0B6BCB`)**: Non-urgent operational notices, telemetry notes, and general information.
  - Container: `#E1EDFA` | On Info Container: `#003B72`

### Surfaces & Typography
- **Canvas Background**: `#F8F9FA` creates separation between panels without glare.
- **Surface / Cards**: `#FFFFFF` pure white elevation for clinical records, forms, and tables.
- **Surface Variant**: `#EDEFF3` for table alternate rows, panel headers, and muted control beds.
- **Text Primary**: `#212529` for clinical notes, diagnostic data, and headlines.
- **Text Muted**: `#5C636A` for metadata, timestamps, and contextual hints.
- **Text Inverse**: `#FFFFFF` for primary button text and dark navigation bars.
- **Borders**: Soft Border `#D5DAE0` for standard container bounding; Strong Border `#7E8A99` for form inputs and structural dividers.

## Typography

Typography relies entirely on **Inter** to ensure maximum legibility at high data densities, medical charts, and small-screen diagnostic displays.

- **Tabular Figures**: Numeric clinical metrics (dosages, patient weights, vitals, financial totals) must use OpenType tabular numbers (`font-feature-settings: "tnum" 1`) to guarantee perfect vertical alignment.
- **Hierarchy Rules**:
  - `headline-xl` and `headline-lg` are reserved for screen-level titles and clinical module overviews.
  - `headline-md` and `headline-sm` designate card headers, patient sheet sections, and diagnostic panels.
  - `body-md` is the primary interface workhorse for clinical notes, prescription summaries, and patient histories.
  - `label-*` styles govern data keys, table column headers, and status chips, enforcing uppercase or capitalized clarity with positive letter spacing.

## Layout & Spacing

The layout is built on a rigid 8pt base grid (with 4pt micro-steps for compact data tables and inputs).

### Spatial Architecture
- **Application Shell**:
  - **Fixed Sidebar Navigation**: Width of `16rem` (256px), background `#003366`, anchored along the left edge.
  - **Top Toolbar**: Height of `4rem` (64px), fixed along the top, utilizing `#003366` to form a cohesive clinical frame.
  - **Workspace Canvas**: Spans the remaining viewport with `#F8F9FA`, containing fluid data grids and multi-column clinical cards.
- **Grid Structure**:
  - Desktop: 12-column layout with `gutter-lg` (1.5rem) and outer margin `margin-lg` (2rem).
  - Tablet: 8-column layout with `gutter` (1rem) and outer margin `margin` (1rem).
  - Mobile: 4-column single-stack view with collapsible drawer navigation.

## Elevation & Depth

To preserve clinical austerity and avoid visual noise, depth is achieved through **low-contrast outlines** and deliberate surface color shifts rather than heavy drop shadows:

- **Flat Baseline**: Cards and structural panels sit on `#FFFFFF` with a 1px border of `#D5DAE0` against the canvas `#F8F9FA`.
- **Level 1 (Hover & Dropdowns)**: Subtle diffused shadow (`0 2px 4px rgba(0, 51, 102, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)`) to lift floating menus, tooltips, and interactive card states.
- **Level 2 (Modals & Overlays)**: Focused clinical dialogs and alert sheets utilize `0 8px 24px rgba(0, 28, 61, 0.12)` paired with a soft dark backdrop overlay (`rgba(33, 37, 41, 0.4)`).
- **Z-Index Layering**:
  - Canvas: 0
  - Surface Cards: 1
  - Top Toolbar & Fixed Sidebar: 100
  - Dropdowns & Date Pickers: 200
  - Clinical Modals & Drawers: 300

## Shapes

The design uses **Level 1 (Soft)** roundedness. Medical and scientific interfaces require structured rectangular boundaries to maximize data density and visual composure.

- **Base Radius (`0.25rem` / 4px)**: Standard for form fields, table container cells, buttons, and status chips.
- **Card & Modal Radius (`0.5rem` / 8px)**: Applied to self-contained patient record cards, telemetry panels, and floating dialogs.
- **Pill Exceptions**: Circular radiuses (`9999px`) are strictly restricted to numeric notification badges, avatar circles, and segmented toggle sliders.

## Components

### Buttons
- **Primary**: Background `#003366`, Text `#FFFFFF`, Border 1px solid `#003366`. Hover: `#002A52`. Focus: Outline 2px solid `#4682B4`, outline offset 2px.
- **Secondary / Outlined**: Background `#FFFFFF`, Text `#003366`, Border 1px solid `#D5DAE0`. Hover: Background `#EDEFF3`, Border `#7E8A99`.
- **Danger**: Background `#DC3545`, Text `#FFFFFF`. Hover: `#BD2130`.

### Status Chips & Badges
Chips convey operational health status with high-contrast container-to-text pairs:
- **Confirmed / Completed / Vacunas al Día**: Background `#E2F2E7`, Text `#145C24`, Border 1px solid `#28A745`.
- **Pending / Próxima a Vencer**: Background `#F9EEDC`, Text `#6B3F00`, Border 1px solid `#B26A00`.
- **Cancelled / Baja / Error**: Background `#FBEAEB`, Text `#7A1120`, Border 1px solid `#DC3545`.
- **Info / Observación**: Background `#E1EDFA`, Text `#003B72`, Border 1px solid `#0B6BCB`.
- **Brand / Active Consultation**: Background `#D9E4F5`, Text `#001C3D`, Border 1px solid `#003366`.

### Cards & Panels
- Background `#FFFFFF`, Border 1px solid `#D5DAE0`, Radius `0.5rem`, Padding `1.5rem`.
- Section dividers within cards utilize a 1px solid `#EDEFF3` rule.

### Input Fields & Controls
- **Standard Input**: Height 38px, Background `#FFFFFF`, Border 1px solid `#7E8A99`, Radius `0.25rem`, Text `#212529`.
- **Focus**: Border 1px solid `#4682B4`, Box-shadow `0 0 0 3px rgba(70, 130, 180, 0.2)`.
- **Checkboxes & Radios**: 16px dimension. Checked background `#003366`, unchecked border `#7E8A99`.

### Data Tables
- Header row background `#EDEFF3`, text `#5C636A`, uppercase `label-sm`.
- Alternating rows `#FFFFFF` and `#F8F9FA` on dense tables. Row borders `#D5DAE0`.
- Numeric columns right-aligned with tabular figures enabled.