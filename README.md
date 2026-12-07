# HEADWAY INSTITUTE – Official Website

**Your Pathway to Success**  
*Quality Education | Expert Guidance | Career Development*

Official web application for **Headway Institute** (Coaching Centre & Educational Institute), Model Town, Bahadurgarh – 124507 (Haryana), India.

---

## Institute Contact & Social Links

- **Website:** https://headwayinstitute.in
- **Phone:** +91 7056975713 / +91 7056975173
- **WhatsApp:** https://wa.me/917056975713
- **Email:** headywayinstitute@gmail.com
- **Address:** Gali No. 2, Nahra Nahri Road, Above Hero Electric Showroom, 1st Floor, Model Town, Bahadurgarh – 124507 (Haryana), India.
- **Instagram:** https://www.instagram.com/headwayinstitute.in/
- **Threads:** https://www.threads.com/@headwayinstitute.in
- **Facebook:** https://www.facebook.com/share/1cuhRD5Ycs/
- **LinkedIn:** https://www.linkedin.com/in/headway-institute-coaching-centre-335517449/

---

## Course Categories Covered

1. **School Education (Classroom Coaching):** Classes 6th to 10th (All Subjects, Academic Coaching, Regular Study Support)
2. **Senior Secondary Education (Classroom Coaching):** Classes 11th & 12th — Science (Physics, Chemistry, Mathematics, Biology), Commerce (Accountancy, Economics, Business Studies), Arts / Humanities (History, Political Science, Geography)
3. **NIOS Education:** Class 10th & Class 12th
4. **Pharmacy & Paramedical Courses (Admission Guidance):** D.Pharm, B.Pharm, ANM, GNM, B.Sc. Nursing, BMLT, DMLT
5. **Engineering & Technology (Admission Guidance):** B.Tech, M.Tech
6. **Management Courses (Admission Guidance):** MBA, BBA (Regular / Distance)
7. **Graduation Courses (Admission Guidance):** BCA, BA, B.Com
8. **Post-Graduation Courses (Admission Guidance):** M.Com, M.Ed
9. **Education Courses (Admission Guidance):** B.Ed, B.Ed (Special Education)
10. **Polytechnic (Admission Guidance):** Polytechnic (After Class 10th)

---

## Local Development Setup

```bash
cd headway-website
npm install
npm run dev
```

Verify linting and production build:
```bash
npm run lint
npm run build
```

---

## Firebase Setup Instructions

The Admission Enquiry Form, Contact Form, Gallery uploads, Testimonials, Notices, Settings, Reports, and Admin Dashboard (`/admin`) use **Firebase Authentication**, **Cloud Firestore**, and **Firebase Storage**.

> **Note:** Email delivery via FormSubmit to `headywayinstitute@gmail.com` and Cloud Firestore database storage are two separate functions. FormSubmit email delivery is always preserved on both forms. When Firebase credentials are configured, submissions are **also** saved to Firestore (`admission_enquiries` and `contact_messages` collections) so they appear in the Admin Dashboard. Existing FormSubmit emails sent before Firebase was configured do not automatically backfill into Firestore.

1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Email/Password**, disable public sign-up (`User actions → Enable create (sign-up)` unchecked), and create your admin user(s) under **Authentication → Users**.
3. Explicitly authorize your admin account(s):
   - Add the authorized admin email(s) to `VITE_ADMIN_EMAILS` in `.env.local` / Vercel (comma-separated).
   - In **Cloud Firestore**, create an `admins` collection with a document whose ID is the admin user's **UID** (or lowercase **email**) containing `{ "active": true, "role": "admin" }`, or set the Firebase Auth custom claim `{ "admin": true }`.
4. Create a **Cloud Firestore** database and deploy the rules in `headway-website/firestore.rules` (which enforce `isAdmin()` on all admin reads/writes).
5. Enable **Firebase Storage** and deploy `headway-website/storage.rules` if you plan to upload new gallery photographs from `/admin/gallery`.
6. Copy `headway-website/.env.example` to `headway-website/.env.local` and fill in your Firebase Web App credentials and `VITE_ADMIN_EMAILS`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_ADMIN_EMAILS=admin@headwayinstitute.in
   ```

---

## Hosting & Deployment (Vercel)

1. Push the repository to GitHub/GitLab/Bitbucket (ensure `.env.local` is not committed).
2. Import the repository into [Vercel](https://vercel.com/).
3. Set the Root Directory to `headway-website` (or deploy from the root using the included root `vercel.json`).
4. Add the six `VITE_FIREBASE_*` environment variables and `VITE_ADMIN_EMAILS` under **Project Settings → Environment Variables**.
5. Deploy (`npm run build` outputs to `dist`).
6. Connect your custom domain `headwayinstitute.in` in Vercel Domains settings.
