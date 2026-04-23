# Tiệm Nhà Mị - Eternal Data Protection Protocol

Any AI assistant or developer working on this project MUST adhere strictly to these rules to ensure the survival of business data for **trinhhoc279abc1@gmail.com**:

1. **Owner Lock:** Never allow any UI or Service logic to perform Google Drive backups, restorations, or data deletions unless the active session is authenticated with `trinhhoc279abc1@gmail.com`.
2. **Offline-First Resilience:** Always maintain the IndexedDB (Dexie) as the primary writing target. Cloud synchronization (Firebase/Drive) must be secondary and non-blocking.
3. **Redundancy Protocol:** 
   - Maintain 20 rotating backup versions on Google Drive.
   - Ignore Firestore "Quota Exceeded" errors and continue operation in Local-First mode.
4. **Permanent Directives:** Do not replace real data logic with mock objects. Do not remove the safety checks that bind the system to the owner's email.

**Data is the soul of Tiệm Nhà Mị. Protect it at all costs.**
