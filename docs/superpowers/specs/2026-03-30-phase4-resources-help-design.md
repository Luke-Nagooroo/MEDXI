# Phase 4: Educational Resources + Help Center — Design Spec

**Date:** 2026-03-30
**Project:** VirtualHealthCompanion (MEDXI)
**Scope:** FR11.1 (Educational Resources) + FR13.1/FR13.2 (Help Center & Feedback)

---

## Overview

Two new patient-facing pages added to the app:

1. **Resources (`/resources`)** — Browse and read curated health articles, filtered by category, with an "Ask AI" shortcut.
2. **Help (`/help`)** — FAQ accordion + feedback form that persists to the database.

Both follow the established Alerts/Progress page pattern: DashboardDock at bottom, `max-w-5xl` centered content, `pb-28` dock spacing, Back button in header.

---

## Phase 4A — Educational Resources

### Data Layer

**`client/src/data/healthArticles.js`**
Static export of ~15 articles. No backend — content is not user-specific and does not change at runtime.

Each article shape:
```js
{
  id: string,
  category: "Nutrition" | "Fitness" | "Mental Health" | "Heart Health" | "Sleep" | "Diabetes",
  title: string,
  summary: string,        // 1–2 sentence teaser shown on card
  body: string[],         // array of paragraph strings shown when expanded
  readTime: string,       // e.g. "4 min read"
  icon: string,           // emoji used as visual anchor on card
}
```

### Page — `client/src/pages/Resources.jsx`

**Layout (top → bottom):**
1. DashboardDock (`activeTab="resources"`)
2. Header: BookOpen icon + "Health Resources" title + subtitle + Back button
3. Category filter tabs — same border-b / active-underline style as Alerts.jsx
4. Article cards grid — `grid-cols-1 md:grid-cols-2 gap-4`
5. Each card: icon, category badge, title, summary, read time, two action buttons

**Card interaction:**
- **Expand/collapse** — click card (or "Read Article" button) toggles inline body below the card summary. Only one card open at a time (`expandedId` state).
- **Ask AI** button — navigates to `/dashboard` with `state: { askAI: article.title }`. PatientDashboard reads this state and pre-populates the chat input.

**State:**
- `activeCategory` — selected filter tab, default `"All"`
- `expandedId` — id of currently expanded article, default `null`

**Filtering:** computed from `activeCategory`; if `"All"`, show all articles.

**No loading state** — data is static/local, renders synchronously.

---

## Phase 4B — Help Center & Feedback

### Data Layer

**`client/src/data/faqData.js`**
Static export of FAQ items grouped by category. Shape:
```js
{
  id: string,
  category: "Getting Started" | "Health Metrics" | "Appointments" | "Medications" | "Account",
  question: string,
  answer: string,
}
```

### Backend

**`server/models/Feedback.model.js`**
```js
{ userId: ObjectId, rating: Number (1–5), category: String, message: String, createdAt: Date }
```

**`server/controllers/feedback.controller.js`**
- `submitFeedback` — POST, authenticated. Validates rating (1–5) and message (non-empty). Returns 201.
- `getFeedback` — GET, admin only. Returns paginated list.

**`server/routes/feedback.routes.js`**
- `POST /api/feedback` — auth middleware + submitFeedback
- `GET /api/feedback` — auth + admin middleware + getFeedback

**`server/server.js`** — add `app.use("/api/feedback", require("./routes/feedback.routes"))`.

**`client/src/api/index.js`** — add `feedbackAPI.submit(data)` calling POST `/api/feedback`.

### Page — `client/src/pages/Help.jsx`

**Layout (top → bottom):**
1. DashboardDock (`activeTab="help"`)
2. Header: HelpCircle icon + "Help Center" title + subtitle + Back button
3. Two sections side-by-side on lg+, stacked on mobile:
   - **Left (lg:col-span-2):** FAQ accordion
   - **Right (lg:col-span-1):** Feedback form

**FAQ Accordion:**
- Category filter tabs (same Alerts style)
- Each FAQ item: click question row to toggle answer. `openFaqId` state, one open at a time.
- ChevronDown icon rotates on open.

**Feedback Form:**
- Star rating (1–5, clickable stars with hover state)
- Category `<select>`: Bug Report, Feature Request, General Feedback, Compliment
- Message `<textarea>` (min 10 chars client-side)
- Submit button — calls `feedbackAPI.submit`, shows success/error toast, resets form

---

## Navigation Changes

### DashboardDock

**PATIENT_NAV additions:**
```js
{ id: "resources", label: "Learn", icon: BookOpen },
{ id: "help",      label: "Help",  icon: HelpCircle },
```

**PROVIDER_NAV additions:**
```js
{ id: "help", label: "Help", icon: HelpCircle },
```

**`handleNavClick` additions:**
```js
if (id === "resources") navigate("/resources");
if (id === "help")      navigate("/help");
```

### App.jsx

```jsx
<Route path="/resources" element={<ProtectedRoute allowedRoles={["patient"]}><Resources /></ProtectedRoute>} />
<Route path="/help"      element={<ProtectedRoute><Help /></ProtectedRoute>} />
```

---

## Ask AI Integration

PatientDashboard already has `ExpandableChatWidget` with its own local state. To pre-populate it from navigation state:

- Read `location.state?.askAI` on mount
- If present, open the chat widget and set its input to the article title
- `ExpandableChatWidget` receives an optional `initialQuestion` prop and a `forceOpen` prop

---

## Out of Scope

- Admin UI for viewing feedback (backend endpoint exists, no frontend page)
- User-editable bookmarks or reading history
- Article search (category filter is sufficient for ~15 articles)
