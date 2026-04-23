# Tiệm Nhà Mị - Production Directives

## Core Philosophy
This application is used in **production** for a real business and is intended for **permanent long-term use**. Every architectural decision must prioritize **reliability**, **data integrity**, and **offline availability**.

## Technical Standards
- **Owner-Exclusive Data Management:** All high-level data operations (Google Drive Backup, Restore, Cloud Sync) are EXCLUSIVELY bound to the email **trinhhoc279abc1@gmail.com**. No other account, regardless of staff/admin status, is permitted to modify or access the backup system.
- **Eternal Cloud Backup:** The system must maintain a versioned history of the last 20 backups on Google Drive. These backups must be treated as the ultimate source of truth for device migration.
- **Local-First Architecture:** Always use IndexedDB (via Dexie) as the primary source of truth for UI state. Users must be able to perform all business operations (orders, products, transactions) without an internet connection.
- **Data Redundancy:**
    - **Firestore:** Real-time synchronization for multi-device support.
    - **Google Drive:** Permanent, versioned backups to protect against Cloud quota limits or accidental deletions.
- **Quota Resilience:** When Google Cloud/Firestore quotas are exceeded, the app must ignore the errors and lock into "Local-First / Offline mode" gracefully without interrupting the user's flow.
- **AI Constraint:** AI developers MUST NOT remove, bypass, or mock the data preservation logic. All future edits must preserve the "Offline-First" and "Owner-Verfied" integrity.

## Visual Identity
- **Themes:** Modern, polished aesthetic using "Pink-600" as the primary action color and "Slate" for structural components.
- **UI/UX:** Every element must be touch-friendly, accessible, and high-contrast. Avoid generic or "bootstrap" looks.

## Development Workflow
- **Verification:** Always run `lint_applet` before finalizing changes.
- **No Mock Data:** Never replace real database logic with mock data arrays.
