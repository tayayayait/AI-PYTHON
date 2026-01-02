# Smoke Test Checklist

These steps validate the core flows without external tooling.

## Setup
- npm install
- npm run dev
- (optional) npm run server

## Dashboard
- Load `/dashboard` and confirm KPI cards render.
- Change filters (status, assignee, search) and verify the table updates.
- Navigate to a case by clicking a row.

## Cases List
- Load `/cases` and confirm filters (status, assignee, risk, search) render.
- Apply a filter and verify results and pagination update.
- Click a row to navigate to `/cases/:id`.
- Verify empty state renders when filters produce no results.

## Case Detail
- Confirm source tabs (chat/call/email) switch correctly.
- Trigger AI analysis and verify summary/evidence/confidence sections render.
- Edit summary, save, and confirm toast/banner behavior.

## OCR Review
- Switch to scroll view and verify virtualization (only a few pages visible).
- Select a low-confidence field and verify highlight syncing.
- Try save with low-confidence unedited field and verify error banner.
- Save after resolving low-confidence fields and confirm success toast.

## Critical Flow
- Dashboard -> Case Detail -> OCR Review -> Save
- Steps:
  - From `/dashboard`, click a case row to open `/cases/:id`.
  - Click "문서 / OCR" in sidebar.
  - Adjust or accept a low-confidence field suggestion.
  - Click "검토 저장" and verify success toast.

## Customer Portal
- Switch role to Customer and verify `/customer/chat` and `/customer/status` render.
- Ensure internal pages redirect when role is Customer.

## Masking
- Toggle "Sensitive data masking" in Settings and verify names/fields are masked.
