# Headway Institute — Backup & Recovery Guide

This project uses a **split backup strategy** to keep Firebase on the **Spark (free)** plan while ensuring both structured database records and binary files in Cloudflare R2 can be recovered.

---

## 1. Firestore Database Backup (Structured Data)

* **Tool:** Built-in read-only JSON export in **Admin Portal → Reports & Analytics** (`src/lib/firestoreBackup.ts`, `exportFirestoreBackup`).
* **Included Collections:** `admission_enquiries`, `contact_messages`, `courses`, `gallery`, `testimonials`, `notices`, `settings`, `students`, `study_materials`, and the signed-in admin's `admins` record.
* **Excluded:** Binary files stored in Cloudflare R2 (these are backed up separately below).
* **Recommended Cadence:** Export and store a dated JSON backup weekly (and before any major schema/data update) in a secure offline folder or encrypted cloud drive.

---

## 2. Cloudflare R2 File Backup & Recovery

* **Buckets:**
  * `headway-public-media` (public gallery images under `gallery/`)
  * `headway-private-materials` (private Study Notes PDFs under `study-notes/`)
* **Static Site Assets:** All 17 built-in gallery/brochure/logo files in `public/` and raw originals in `source-images/` are versioned directly in Git.

### Recommended R2 Backup Controls
1. **Enable R2 Object Versioning** on both `headway-public-media` and `headway-private-materials` in the Cloudflare Dashboard so accidental overwrites/deletes can be restored.
2. **Periodic Read-Only Sync (`rclone`):**
   * Configure an `rclone` remote (`headway-r2`) using a read-only R2 API token.
   * Run read-only syncs to an encrypted local backup folder:
     ```bash
     rclone sync headway-r2:headway-private-materials ./backups/r2-private-materials --progress
     rclone sync headway-r2:headway-public-media ./backups/r2-public-media --progress
     ```
3. **Metadata Reconciliation:** Every uploaded gallery photo (`gallery/{id}`) and study material (`study_materials/{id}`) stores its `r2Key` in Firestore. Cross-checking the Firestore JSON backup against the R2 object listing confirms zero orphaned or missing files.

---

## 3. Rollback & Recovery Procedure

1. **Application Rollback:** Redeploy the previous production deployment in Vercel Dashboard (or `git revert` + push). All 17 static gallery images in `public/` and existing Firestore collections remain intact.
2. **Firestore Recovery:** Restore records from the latest `headway-firestore-backup-*.json` using `deserializeFirestoreValue` (`src/lib/firestoreBackup.ts`).
3. **R2 Recovery:** Restore objects from R2 Object Versioning or re-upload from `./backups/r2-*` using `rclone copy` while keeping `r2Key` paths identical so existing Firestore references resolve immediately.
