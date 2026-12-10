# Event Management & Registration Platform

A full-stack MERN app where organizations sign up, create events, build a public landing page for each event, collect registrations through a custom form, and manage everything from a dashboard. All registrations are free.

Built as the take-home assignment for Addon Shareware Private Limited.

> **Status:** work in progress. The backend for modules 1 to 8 is built (auth, dashboard, events, landing page, form builder, tickets, publishing, public page and participant registration). Participant management, CSV export and cancel/delete are still to do, and the React client has not been started yet. See [Features](#features) and the [Progress log](#progress-log).

---

## Table of contents

1. [Tech stack and why](#tech-stack-and-why)
2. [Architecture](#architecture)
3. [Project structure](#project-structure)
4. [Getting started](#getting-started)
5. [Environment variables](#environment-variables)
6. [Authentication and sessions](#authentication-and-sessions)
7. [Access control](#access-control)
8. [Validation](#validation)
9. [Image uploads](#image-uploads)
10. [API reference](#api-reference)
11. [Database design](#database-design)
12. [How the landing page works](#how-the-landing-page-works)
13. [Features](#features)
14. [Test credentials](#test-credentials)
15. [Assumptions](#assumptions)
16. [Known issues and limitations](#known-issues-and-limitations)
17. [Progress log](#progress-log)

---

## Tech stack and why

| Layer                      | Choice                                                                                     | Why                                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend _(planned)_       | React + Vite, React Router                                                                 | Fast dev server and a simple setup. SEO is not required, so Next.js is unnecessary.                                                            |
| UI _(planned)_             | Tailwind CSS + shadcn/ui                                                                   | Accessible components that live in our codebase and are easy to customise.                                                                     |
| Forms and data _(planned)_ | React Hook Form, Zod, TanStack Query                                                       | The registration form is generated at runtime, so a Zod schema built from the field config gives instant client validation.                    |
| Backend                    | Node.js + Express 5                                                                        | Standard MERN API layer. Express 5 forwards errors thrown in async handlers to the error middleware, so controllers need no try/catch wrapper. |
| Database                   | MongoDB (Atlas) + Mongoose                                                                 | See below.                                                                                                                                     |
| Validation                 | Zod 4                                                                                      | One schema per route describing `body`, `params` and `query`. The brief requires validation on both client and server.                         |
| Passwords                  | bcrypt                                                                                     | Salted and deliberately slow. Passwords are limited to 72 bytes, which is bcrypt's input limit.                                                |
| Auth                       | Short-lived JWT access token plus a rotating refresh token tied to a server-side `Session` | Sessions can be revoked, and refresh-token theft can be detected.                                                                              |
| Uploads                    | Multer (memory storage) + Cloudinary                                                       | Free-tier hosts wipe local disk on redeploy.                                                                                                   |
| Rate limiting              | express-rate-limit                                                                         | Protects sign-up, login and registration, which are public.                                                                                    |
| Email                      | Nodemailer + Mailtrap (sandbox)                                                            | Sandbox is allowed by the brief.                                                                                                               |
| Deployment _(planned)_     | Render (API), Vercel (client), MongoDB Atlas                                               | All have free tiers.                                                                                                                           |

### Why MongoDB

- Landing page sections and registration form fields are flexible, nested structures. Each event has a different set of them, and they are always loaded and edited together with the event. Embedded documents fit this much better than many small relational tables.
- Each event collects different fields, so a registration stores its answers as a keyed object instead of a wide table with many nullable columns.
- The main weakness is concurrency (two people taking the last seat). We handle it with atomic conditional `$inc` updates on the seat counters.
- Tradeoff: multi-document transactions (used for sign-up, token rotation and registration) require a replica set. Atlas provides one.

---

## Architecture

Each feature is a module with the same layers:

```
router  ->  controller  ->  service  ->  repository  ->  Mongoose model
 routes     HTTP only       business      database         schema
                            rules         queries
```

- **Controllers** read the validated input from `req.validated`, call a service and send the response. No business logic.
- **Services** hold the rules (ownership checks, slug generation, merging updates, token rotation, section rules).
- **Repositories** are the only place that talks to Mongoose queries.

Every response uses one envelope:

```json
{ "success": true, "message": "Events fetched successfully", "data": {} }
```

Errors use `{ "success": false, "message": "...", "details": { "code": "VALIDATION", "details": [ ... ] } }`. For validation errors the inner `details` is a list of `{ "path": "body.date", "message": "Enter a valid date" }`. Status codes: `400` validation, `401` missing or invalid authentication, `404` not found, `409` business-rule conflict, `429` rate limited.

### Request pipeline

```
request
  -> rate limiter            public write routes only (register, login)
  -> authenticate            protected routes only: verifies the access token and the session
  -> acceptImages(...)       multipart routes only: parses form-data, enforces size and type
  -> validate(schema)        Zod checks body, params and query; result goes to req.validated
  -> storeImages(...)        multipart routes only: uploads to Cloudinary AFTER validation passed
  -> controller -> service -> repository
  -> cleanupUploadsOnError   deletes freshly uploaded images if anything later failed
  -> error middleware
```

---

## Project structure

```
.
├── README.md
├── server/
│   ├── .env.example
│   └── src/
│       ├── server.js                 # starts the HTTP server, graceful shutdown
│       ├── app.js                    # Express app: middleware, routes, health check, 404, error handler
│       ├── router.js                 # mounts every module under /api
│       ├── config/                   # auth, cloudinary, database, email transporter
│       ├── errors/                   # AppError, ValidationError, ConflictError, NotFoundError, RateLimitError
│       ├── middlewares/
│       │   ├── authentication.middleware.js
│       │   ├── validate.middleware.js
│       │   ├── upload.middleware.js        # acceptImages, storeImages, cleanupUploadsOnError
│       │   ├── rateLimit.middleware.js
│       │   └── error.middleware.js
│       ├── models/
│       │   ├── user.model.js
│       │   ├── organization.model.js
│       │   ├── session.model.js
│       │   ├── refreshToken.model.js
│       │   ├── event.model.js
│       │   ├── registration.model.js
│       │   ├── constants.js          # enums shared by models and validators
│       │   └── landingPageDefaults.js
│       ├── modules/
│       │   ├── auth/                 # router, controller, service, repository, validation, session service
│       │   ├── organization/         # repository helpers used by auth and profile lookup (no router)
│       │   ├── dashboard/            # router, controller, service, repository
│       │   ├── event/                # router, controller, service, repository, validation
│       │   ├── landing-page/         # theme, sections and image upload for an event's landing page
│       │   ├── tickets/              # ticket categories, capacity, registration dates
│       │   ├── form-builder/         # registration form fields
│       │   ├── publishing/           # publish, unpublish, close and reopen registrations
│       │   ├── public-event/         # the public event page (no login)
│       │   └── registration/         # participant registration and confirmation lookup (no login)
│       └── utils/                    # password, tokens, cookies, cloudinary, slug, validators, helpers
└── client/                           # (planned) React + Vite app
```

Several modules are mounted under the event router (`/event/:id/...`), so they share its `authenticate` middleware and its upload cleanup.

---

## Getting started

### Prerequisites

- Node.js 22 or newer (`helmet@9` requires it)
- A MongoDB **replica set**. A free MongoDB Atlas cluster works. A plain local `mongod` does **not**, because sign-up, token rotation and registration use transactions. To run locally, start `mongod --replSet rs0` and run `rs.initiate()` once.
- A Cloudinary account (free)
- A Mailtrap inbox (for confirmation emails)

### Run the server

```bash
git clone <repo-url>
cd <repo>/server
npm install
cp .env.example .env     # then fill in the values
npm run dev
```

The API starts on `http://localhost:<PORT>`. Health check: `GET /health` (outside `/api`). Any unknown route returns `404 { "message": "Route not found", "success": false }`.

### Run the client

_(To be added once the client is created.)_

### Seed data

_(To be added: a seed script that creates a demo organization with sample events and registrations, so reviewers can log in immediately.)_

---

## Environment variables

Copy `server/.env.example` to `server/.env`. Never commit `.env`.

| Variable                                                               | Required    | Used for                                                                |
| ---------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------- |
| `PORT`                                                                 | Yes         | Port the API listens on. The server refuses to start without it.        |
| `NODE_ENV`                                                             | No          | `production` turns on `Secure` cookies and the `__Host-` cookie prefix. |
| `CLIENT_URL`                                                           | Yes         | Allowed CORS origin and the base URL used in emails and public links.   |
| `MONGODB_URI`                                                          | Yes         | MongoDB connection string (must be a replica set).                      |
| `ACCESS_TOKEN_SECRET`                                                  | Yes         | Signs access tokens. The server refuses to start without it.            |
| `IP_HASH_SECRET`                                                       | Yes         | Key used to hash IP addresses before they are stored on a session.      |
| `COOKIE_CROSS_SITE`                                                    | No          | Set `true` only if client and API are on different sites in production. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Yes         | Image uploads. The server refuses to start without them.                |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`       | Yes (email) | Confirmation emails.                                                    |

Access token lifetime and session idle/absolute lifetimes are constants in `src/config/auth.config.js`.

---

## Authentication and sessions

**Sign-up** creates a `User` (login identity) and an `Organization` (profile) in one transaction, so you never get one without the other. The password is hashed with bcrypt. The response never includes the hash. Sign-up does not log the user in. Email verification is not required.

**Login** checks the password, then creates a `Session` and a first `RefreshToken`. It returns the access token in the response body and sets the refresh token as a cookie.

| Token              | Where it lives                                                                          | Lifetime                  | Contents                               |
| ------------------ | --------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------- |
| Access token (JWT) | Response body. The client keeps it in memory and sends `Authorization: Bearer <token>`. | Short                     | `userId`, `sessionId`, `orgId`, `role` |
| Refresh token      | `httpOnly` cookie. Only its SHA-256 hash is stored in the database.                     | Until the session expires | 256 random bits, no data               |

**Refresh (`POST /api/auth/rotate-tokens`)** uses the cookie. Each refresh token works once. The server marks it `used`, issues a new one and links the two (`replacedByToken`). A database index guarantees only one `active` token per session.

**Reuse detection:** if a token that was already `used` is presented again, someone may have copied it. The whole session is revoked and the user must log in again.

**Session limits:** a session ends after a period of inactivity (idle expiry) or a maximum total age (absolute expiry), whichever comes first. A deactivated user cannot refresh.

**The `authenticate` middleware** does more than verify the JWT. It also checks the session in the database (active, not expired, belongs to the token's user), so logging out, revoking a session or deactivating an organization takes effect immediately instead of when the access token expires.

**Logout** uses the refresh cookie, not the access token, so a user whose access token already expired can still log out. It revokes the session and clears the cookie.

**Cookie settings:** `httpOnly`, `Secure` in production, name `__Host-refreshToken` in production. `SameSite=Lax` by default. If the client and API are on different sites (for example Vercel and Render), set `COOKIE_CROSS_SITE=true` to switch to `SameSite=None`.

**Login errors** are deliberately identical for "no such email" and "wrong password" (same status, same message, and a dummy bcrypt comparison so the response time is similar), so the endpoint can't be used to find out which emails are registered.

**Client rules** (for when the React app is built):

- Send requests with `credentials: "include"` so the cookie is sent.
- Keep the access token in memory, not in `localStorage`.
- Allow only **one** refresh request at a time. Two parallel refreshes with the same token look like token reuse and revoke the session.

---

## Access control

Enforced on the server, not just hidden in the UI.

1. `authenticate` identifies the caller and loads their organization id into `req.user.orgId`.
2. The organization id is **never** read from the request body, params or query.
3. Every event and registration query includes `{ orgId }`. An event that belongs to another organization is reported as `404 Not found`, the same as an event that doesn't exist.
4. The `Registration` collection stores `orgId` as well, so a registration can be checked for ownership with one query.
5. Zod strips unknown keys from every request, so a client can't set `orgId`, `status`, `slug` or `registeredCount` by adding them to the body.
6. Images referenced from a landing page must live in the organization's own Cloudinary folder (`events/<orgId>/`), so one organization can't use or delete another's uploads.

---

## Validation

Every route has a Zod "request" schema describing the parts of the request it uses:

```js
export const updateEventRequest = z.object({
  params: eventIdSchema,
  body: updateEventSchema,
});

eventRouter.put("/:id", acceptImages("banner", "logo"), validate(updateEventRequest), ...);
```

- `validate(schema)` parses `{ body, params, query }` together. On failure it returns `400` with the list of `{ path, message }` problems. On success it puts the **parsed** result on `req.validated`.
- Controllers use `req.validated.body`, not `req.body`, so they receive trimmed, converted values (for example a date string already turned into a `Date`) and never see keys the schema didn't declare.
- Rules that span several fields (end time after start time, venue required for offline events) are checked on create and again on update against the stored values merged with the new ones.
- Landing page section content is a different shape per section type. A discriminated union on `type` validates each one with its own schema, and a single-section update is merged with the stored data and re-validated against that type.

---

## Image uploads

Images are uploaded as part of the create/update request using `multipart/form-data`, with one exception: images inside landing page sections (speaker photos, sponsor logos) use a small upload endpoint, because a section can hold many of them.

| Request                                   | File fields      | Saved to                                     |
| ----------------------------------------- | ---------------- | -------------------------------------------- |
| `POST /api/auth/register`                 | `logo`           | `Organization.logoUrl`                       |
| `POST /api/event`, `PUT /api/event/:id`   | `banner`, `logo` | `Event.bannerUrl`, `Event.logoUrl`           |
| `POST /api/event/:id/landing-page/images` | `image`          | Returns `{ url }` to put into a section item |

**Rules:** JPEG, PNG or WebP only. Max 2 MB per file. The file's real content is checked (its first bytes must match a JPEG, PNG or WebP), not just the type the browser claims.

**Flow:** the file is held in memory, the text fields are validated, and only then is the image sent to Cloudinary (into `events/<orgId>`, and `events/<orgId>/landing` for section images). A client can't submit an arbitrary image URL for the banner or logo. Section image URLs are accepted only if they point to the organization's own folder.

**Cleanup:**

- If one of two uploads fails, the other is deleted.
- If anything fails after the upload (for example a database error), `cleanupUploadsOnError` deletes the uploaded images so nothing is orphaned.
- When a banner, logo or section image is replaced or removed, the old file is deleted from Cloudinary after the database update succeeds.

**Nested fields** in form-data use bracket notation, for example `organizer[name]` and `contact[email]`.

---

## API reference

Base path: `/api`. Protected routes need `Authorization: Bearer <accessToken>`. Login and token rotation return the access token in JSON and set the refresh token in an HttpOnly cookie. For cross-origin browser requests send credentials: `fetch(url, { credentials: "include" })`.

### Auth

| Method | Path                  | Auth           | Body                                                                             | Description                                                                                                    |
| ------ | --------------------- | -------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| POST   | `/auth/register`      | No             | form-data: `orgName`, `email`, `phone`, `password`, `description?`, file `logo?` | Create an organization account. Password: at least 8 characters, a letter and a digit, at most 72 UTF-8 bytes. |
| POST   | `/auth/login`         | No             | JSON: `email`, `password`                                                        | Returns the access token and session id, and sets the refresh cookie.                                          |
| POST   | `/auth/rotate-tokens` | Refresh cookie | none                                                                             | Returns a new `accessToken` and replaces the cookie.                                                           |
| POST   | `/auth/logout`        | Refresh cookie | none                                                                             | Revokes the session and clears the cookie.                                                                     |
| GET    | `/auth/me`            | Yes            | none                                                                             | The current user and organization profile.                                                                     |

Refresh tokens are HttpOnly; the frontend must not try to read them in JavaScript.

### Dashboard (organization only)

`GET /dashboard` returns everything the home screen needs in one request:

```json
{
  "success": true,
  "message": "Dashboard fetched successfully",
  "data": {
    "stats": {
      "totalEvents": 9,
      "activeEvents": 3,
      "draftEvents": 2,
      "upcomingEvents": 4,
      "pastEvents": 3,
      "totalRegistrations": 148
    },
    "upcoming": [
      {
        "_id": "...",
        "name": "TechFest 2027",
        "slug": "techfest-2027",
        "date": "2027-03-14T00:00:00.000Z",
        "status": "published"
      }
    ],
    "past": [
      {
        "_id": "...",
        "name": "Winter Workshop",
        "date": "2026-12-01T00:00:00.000Z"
      }
    ],
    "recentRegistrations": [
      {
        "registrationId": "EVT-A8K2P9",
        "name": "Asha",
        "email": "asha@example.com",
        "ticketCategory": "Student Pass",
        "registeredAt": "2027-01-12T10:00:00.000Z",
        "event": {
          "id": "...",
          "name": "TechFest 2027",
          "slug": "techfest-2027"
        }
      }
    ]
  }
}
```

- `upcoming` holds the 5 soonest events, `past` the 5 most recent, and `recentRegistrations` the 10 newest. The counters give the totals for "view all" links.
- The "create event" quick action is a button in the client that opens the event creation flow, so it needs no API.
- `event` inside a recent registration is `null` if that event was deleted.
- Date calculations use UTC. Data is scoped to the organization in the access token.

### Events (organization only)

| Method | Path         | Description                                                                                                                                                            |
| ------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/event`     | Create a **draft** event. form-data with the details below plus optional files `banner` and `logo`.                                                                    |
| GET    | `/event`     | List own events. Query: `q` (search name), `status`, `when` (`upcoming` or `past`), `page` (default 1), `limit` (default 10, max 50). Returns `{ items, pagination }`. |
| GET    | `/event/:id` | One event with its full landing page, form and ticket configuration.                                                                                                   |
| PUT    | `/event/:id` | Update details and/or images. Send only the fields that change. A cancelled event can't be edited.                                                                     |

Event fields: `name`, `description`, `category`, `date` (`YYYY-MM-DD`), `startTime` and `endTime` (`HH:mm`, 24-hour), `mode` (`online` or `offline`), `venue` (required if offline), `meetingLink` (required if online), `organizer[name]`, `organizer[email]`, `contact[email]`, `contact[phone]`.

Update-only fields: `removeBanner` and `removeLogo` (`true` removes the stored image; a newly uploaded file wins over the flag). Nested fields such as `organizer[name]` update only that field and keep its siblings.

Statuses are `draft`, `published`, `closed` and `cancelled`; modes are `online` and `offline`. A new event starts as `draft` with a landing page already filled in from the details the organizer typed (hero heading, about text, contact section).

### Landing page (organization only)

Mounted under the event router. Everything is scoped to the organization in the access token. Cancelled events can't be edited.

| Method | Path                                          | Description                                                                                 |
| ------ | --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| GET    | `/event/:id/landing-page`                     | Returns `{ eventId, slug, status, landingPage }`.                                           |
| PATCH  | `/event/:id/landing-page/theme`               | Update `template` and/or any `theme` field. Send at least one.                              |
| PUT    | `/event/:id/landing-page/sections`            | Replace the whole ordered list of sections.                                                 |
| PATCH  | `/event/:id/landing-page/sections/:sectionId` | Change one section's `enabled` flag and/or its `data`. Returns `{ eventId, section }`.      |
| POST   | `/event/:id/landing-page/images`              | form-data with file `image` (max 2 MB). Returns `201 { url }` to use inside a section item. |

**Theme** (`PATCH .../theme`):

```json
{
  "template": "classic",
  "theme": {
    "primaryColor": "#4f46e5",
    "backgroundColor": "#ffffff",
    "textColor": "#111827",
    "fontFamily": "Poppins"
  }
}
```

Colors must be 6-digit hex (`#rrggbb`). `fontFamily` is one of `Inter`, `Poppins`, `Playfair Display`, `Roboto Slab`. Only the fields sent are changed.

**Replacing sections** (`PUT .../sections`). The array order is the page order. Keep a section's `id` to update or reorder it; leave `id` out to add a new section (the server generates a UUID). An `id` that doesn't belong to the event, or belongs to a different type, is rejected.

```json
{
  "sections": [
    {
      "id": "3f8c...",
      "type": "hero",
      "data": {
        "heading": "TechFest 2027",
        "subheading": "Two days of talks",
        "ctaText": "Register Now"
      }
    },
    { "type": "about", "data": { "body": "Join us for..." } },
    {
      "type": "speakers",
      "data": {
        "items": [
          {
            "name": "Asha Rao",
            "role": "CTO",
            "photoUrl": "https://res.cloudinary.com/..."
          }
        ]
      }
    },
    {
      "type": "contact",
      "enabled": false,
      "data": { "email": "hello@example.com" }
    }
  ]
}
```

**Updating one section** (`PATCH .../sections/:sectionId`). `data` is merged into the stored data (top-level keys), then validated against that section's type. For lists, send the whole `items` array. Example: `{ "data": { "body": "New text" } }` or `{ "enabled": false }`.

**Rules**

- Each of the 9 section types appears at most once. A `hero` section is required and can't be disabled.
- Omitted `data` fields fall back to defaults (for example the section's default title).
- A published or closed event must keep a non-empty hero heading, so the live page is never left blank.
- Section text is plain text only. Clients must render it as text, never as HTML.
- Item images must be uploaded through the images endpoint above. Images no longer used by any section are deleted from Cloudinary after a successful save; the event's banner and logo are never deleted this way.

**Section data**

| Type         | `data`                                                    | List limit |
| ------------ | --------------------------------------------------------- | ---------- |
| `hero`       | `{ heading (150), subheading (300), ctaText (40) }`       |            |
| `about`      | `{ title (80), body (5000) }`                             |            |
| `highlights` | `{ title, items: [{ title, description }] }`              | 12         |
| `schedule`   | `{ title, items: [{ time, title, description }] }`        | 40         |
| `speakers`   | `{ title, items: [{ name, role, bio, photoUrl }] }`       | 30         |
| `sponsors`   | `{ title, items: [{ name, tier, logoUrl, websiteUrl }] }` | 30         |
| `venue`      | `{ title, address, mapLink, directions }`                 |            |
| `faqs`       | `{ title, items: [{ question, answer }] }`                | 20         |
| `contact`    | `{ title, email, phone, note }`                           |            |

`mapLink` and `websiteUrl` must be http or https URLs. `photoUrl` and `logoUrl` must be images uploaded through the images endpoint. Empty strings for optional URLs, emails and phone numbers are stored as `null`.

### Ticket categories and registration settings (organization only)

| Method | Path                                       | Body (JSON)                                                                           | Description                                                                                              |
| ------ | ------------------------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| POST   | `/event/:id/ticket-categories`             | `name`, `description?`, `quantity`                                                    | Add a category. At most 10 per event, names unique (case-insensitive).                                   |
| PATCH  | `/event/:id/ticket-categories/:categoryId` | any of `name`, `description`, `quantity`                                              | Update a category. The quantity can't go below the seats already taken.                                  |
| DELETE | `/event/:id/ticket-categories/:categoryId` | none                                                                                  | Only allowed while nobody has registered in it. A published or closed event keeps at least one category. |
| PATCH  | `/event/:id/registration-settings`         | any of `registrationStart`, `registrationEnd`, `maxRegistrations` (`null` clears one) | Registration window and overall cap.                                                                     |

- Category endpoints return `{ ticketCategory, ticketCategories }`. Each category includes `registered` (seats taken) and `remaining`. Clients can't set `registered`; only registrations change it.
- Dates must be ISO date-times **with a time zone**, e.g. `2027-03-01T09:00:00+05:30` or `...Z`. A bare `2027-03-01T09:00` is rejected because the server can't know whose 9 AM it means. In JavaScript: `new Date(localValue).toISOString()`.
- The overall cap can't be set below the registrations already made, and the end must be after the start (checked against the stored value if only one of the two is sent).
- The settings endpoint returns `{ settings: { registrationStart, registrationEnd, maxRegistrations, registeredCount } }`.

### Registration form (organization only)

`PUT /event/:id/form-fields` replaces the whole form. Send the complete ordered list; the array order is the display order. It returns `{ formFields }`.

```json
{
  "fields": [
    {
      "key": "full_name",
      "label": "Full name",
      "type": "text",
      "isRequired": true
    },
    { "key": "email", "label": "Email", "type": "email", "isRequired": true },
    { "key": "phone", "label": "Phone", "type": "phone", "isRequired": false },
    {
      "label": "College / University",
      "type": "text",
      "isRequired": true,
      "min": 2,
      "max": 80
    },
    {
      "label": "Year of study",
      "type": "dropdown",
      "isRequired": true,
      "options": ["1st", "2nd", "3rd", "4th"]
    },
    { "label": "Age", "type": "number", "min": 16, "max": 60 }
  ]
}
```

| Property               | Meaning                                                                                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `key`                  | Send it for fields that already exist (read them from `GET /event/:id`). Leave it out for new fields; the server generates it from the label (`College / University` becomes `college_university`, with `_2`, `_3` on a clash). |
| `label`, `placeholder` | Text shown to the participant.                                                                                                                                                                                                  |
| `type`                 | `text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`.                                                                                                                                        |
| `isRequired`           | Mandatory or optional.                                                                                                                                                                                                          |
| `options`              | Required for `dropdown` and `radio` (at least 2) and `checkbox` (at least 1). Must be different from each other. Ignored for other types.                                                                                       |
| `min`, `max`           | Length limits for `text` and `textarea`, value range for `number`. Ignored for other types.                                                                                                                                     |

Rules:

- Up to 30 fields per form (1 to 30 in a request).
- **Full Name** and **Email** are built in. They can be renamed and reordered but not removed, re-typed or made optional.
- `mapsTo` and `locked` are decided by the server and ignored if sent.
- Once people have registered, fields can still be added, renamed, reordered and have their options or rules changed. They can't be **removed or changed to another type**, so existing answers are never orphaned or misread.

### Publishing (organization only)

| Method | Path                              | Moves the event                    | Description                                                  |
| ------ | --------------------------------- | ---------------------------------- | ------------------------------------------------------------ |
| POST   | `/event/:id/publish`              | `draft` to `published`             | Makes the public page live.                                  |
| POST   | `/event/:id/unpublish`            | `published` or `closed` to `draft` | Takes the page offline. Registrations already made are kept. |
| POST   | `/event/:id/close-registrations`  | `published` to `closed`            | Page stays public, the form stops accepting sign-ups.        |
| POST   | `/event/:id/reopen-registrations` | `closed` to `published`            | Opens registration again.                                    |

```
draft ──publish──▶ published ──close──▶ closed
  ▲                  │  ▲                 │
  └───unpublish──────┘  └───reopen────────┘
```

Each call returns `{ event: { _id, slug, status, publicPath, publicUrl } }`.

- **Ready checks** (for `publish` and `reopen`): at least one ticket category, the registration end date not already in the past, and a non-empty hero heading on the landing page. If anything fails the response is `400 "This event isn't ready to be published"` with **every** problem in `details`, so the client can show a checklist.
- Asking for the state the event is already in succeeds without changing anything (a double click does no harm).
- A cancelled event can't be changed (`409`). An event taken down by the platform admin can't be published (`403`).
- The status change is a single conditional database update, so an event that was cancelled, taken down or emptied of ticket categories at the same moment is not published by mistake (`409`).

### Public event page (no login)

`GET /public/event/:slug` returns everything a visitor needs in one request. Drafts, cancelled events, events taken down by the admin and unknown links all return the same `404`. Published and closed events are visible.

```json
{
  "success": true,
  "message": "Event fetched successfully",
  "data": {
    "event": {
      "slug": "techfest-2027",
      "name": "TechFest 2027",
      "date": "2027-03-14T00:00:00.000Z",
      "startTime": "10:00",
      "endTime": "17:00",
      "mode": "offline",
      "venue": "Jaipur Expo Centre",
      "organization": {
        "name": "Acme Club",
        "logoUrl": "https://res.cloudinary.com/..."
      },
      "landingPage": {
        "template": "classic",
        "theme": { "primaryColor": "#4f46e5" },
        "sections": [
          {
            "id": "...",
            "type": "hero",
            "data": { "heading": "TechFest 2027" }
          }
        ]
      },
      "formFields": [
        {
          "key": "full_name",
          "label": "Full name",
          "type": "text",
          "isRequired": true
        }
      ],
      "ticketCategories": [
        {
          "_id": "...",
          "name": "General",
          "description": "",
          "remaining": 42,
          "soldOut": false
        }
      ],
      "registration": {
        "open": true,
        "reason": null,
        "opensAt": null,
        "closesAt": "2027-03-10T18:00:00.000Z",
        "seatsRemaining": 42
      }
    }
  }
}
```

- `registration.reason` is `null` when open, otherwise `closed`, `not_started`, `ended` or `sold_out`. The client uses it to replace the form with the right message and, with `opensAt` / `closesAt`, a date.
- `remaining` per category is capped by the event's overall remaining seats, and `seatsRemaining` is the total left.
- Only enabled landing page sections are returned.
- **Not included on purpose:** the online meeting link (participants get it in their confirmation email), `orgId`, seat counters (`quantity`, `registered`, `registeredCount`, `maxRegistrations`), form internals (`mapsTo`, `locked`), hidden landing page sections, and the organization's phone number.
- The response is sent with `Cache-Control: no-store` so seat counts are never stale.
- Slugs are matched case-insensitively and anything that isn't a valid slug is rejected with `400`.

### Participant registration (no login)

| Method | Path                                                | Body                                | Description                                                                                                                                |
| ------ | --------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/event/registration/events/:slug/register`         | JSON: `ticketCategoryId`, `answers` | Register for an event. `answers` is keyed by the event's form field keys. Limited to 30 requests per IP per 15 minutes (`429` after that). |
| GET    | `/event/registration/registrations/:registrationId` | none                                | Confirmation lookup by the `EVT-XXXXXX` registration id. Does **not** expose email, phone or answers.                                      |

- Registration needs an open registration window (the same `getRegistrationState()` used by the public page) and free seats in both the chosen category and the event.
- An email address can register once per event.
- Seat reservation and the registration record are created atomically, so two people can't take the last seat.
- A confirmation email is sent on a best-effort basis. If it fails, the registration is kept and `emailStatus` is set to `failed`.

### Organization

The organization module contains only repository helpers used internally by authentication and the profile lookup. It exposes no HTTP routes.

### Planned

Participant management for organizers (list, search, filters, details), CSV export, and event cancel and delete. These will be added to this section as they are built.

---

## Database design

### Relationships

```mermaid
erDiagram
    USER ||--o| ORGANIZATION : "has profile"
    USER ||--o{ SESSION : "has"
    SESSION ||--o{ REFRESH_TOKEN : "rotates"
    ORGANIZATION ||--o{ EVENT : "creates"
    EVENT ||--o{ REGISTRATION : "receives"
    ORGANIZATION ||--o{ REGISTRATION : "owns (denormalized)"
    EVENT ||--|{ TICKET_CATEGORY : "embeds"
    EVENT ||--|{ FORM_FIELD : "embeds"
    EVENT ||--|| LANDING_PAGE : "embeds"
    LANDING_PAGE ||--o{ SECTION : "embeds"
```

### Design decisions

- **`User` vs `Organization`.** `User` is the login identity (email, password hash, role). `Organization` is the profile. The platform admin (bonus) is a `User` with `role: "admin"` and no `Organization`.
- **Embedded vs referenced.** Ticket categories, form fields and the landing page live inside `Event` because they are always read and written with it. `Registration` is its own collection because it grows without bound.
- **`orgId` on `Registration`.** Denormalised on purpose, so "does this registration belong to the logged-in organization?" is a single indexed query, and the dashboard's recent registrations need no join through events.
- **Seat counters** (`registeredCount`, `ticketCategories[].registered`) are only changed with atomic conditional `$inc`, never read-modify-write.
- **Rules that Mongoose can't express** (end time after start time, `venue` required for offline events, `meetingLink` for online, the shape of each section's `data`) are enforced by Zod in the API layer.
- **Media URLs** (`bannerUrl`, `logoUrl`, section image URLs) are only accepted when they come from the upload pipeline, never copied from arbitrary request input.

### `User`

Login identity. Collection: `users`.

| Field                    | Type                        | Required | Default | Purpose                                                                                                                                      |
| ------------------------ | --------------------------- | -------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `email`                  | String                      | Yes      |         | Login identifier. Lowercased and trimmed. Unique index.                                                                                      |
| `passwordHash`           | String                      | Yes      |         | bcrypt hash. `select: false`, so it is never returned unless a query asks for it with `.select("+passwordHash")` (only the login flow does). |
| `role`                   | String enum `org` / `admin` | Yes      | `org`   | Decides which routes the user can reach.                                                                                                     |
| `isActive`               | Boolean                     | No       | `true`  | When `false` the user cannot log in or refresh. Used by the admin panel to deactivate an organization.                                       |
| `createdAt`, `updatedAt` | Date                        | Auto     |         | `timestamps: true`.                                                                                                                          |

### `Organization`

Profile data from the sign-up form. Collection: `organizations`.

| Field                    | Type              | Required | Default | Purpose                                                              |
| ------------------------ | ----------------- | -------- | ------- | -------------------------------------------------------------------- |
| `userId`                 | ObjectId → `User` | Yes      |         | Which login owns this profile. Unique, so one organization per user. |
| `name`                   | String (max 120)  | Yes      |         | Organization name.                                                   |
| `phone`                  | String            | Yes      |         | Contact phone from the sign-up form.                                 |
| `logoUrl`                | String            | No       |         | Cloudinary URL of the uploaded logo.                                 |
| `description`            | String (max 1000) | No       |         | Short description.                                                   |
| `createdAt`, `updatedAt` | Date              | Auto     |         | `timestamps: true`.                                                  |

### `Session` and `RefreshToken`

- `Session`: one document per logged-in device. Fields: `userId`, `orgId`, `userRole`, `status` (`active` / `revoked`), `lastSeenAt`, `userAgent`, `ipHash`, `createdAt`, `idleExpiresAt`, `absoluteExpiresAt`, `refreshVersion`, `revokedAt`, `revokedReason`. Index on `{ userId, status }`.
- `RefreshToken`: one document per issued refresh token. Fields: `sessionId`, `status` (`active` / `used` / `revoked`), `createdAt`, `usedAt`, `tokenHash`, `replacedByToken`. Only the SHA-256 hash of a token is stored. Indexes: unique `tokenHash`, and a partial unique index allowing only one `active` token per session.

### `Event`

The central document. Collection: `events`. Indexes: `slug` (unique), `{ orgId, date: -1 }`, `{ orgId, status }`, `{ orgId, createdAt: -1 }`.

**Ownership and identity**

| Field   | Type                      | Required | Default | Purpose                                                                                                                                                                             |
| ------- | ------------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orgId` | ObjectId → `Organization` | Yes      |         | Owner. Every query includes it, which is how cross-organization access is blocked.                                                                                                  |
| `slug`  | String                    | Yes      |         | Readable public URL part, e.g. `techfest-2027`. Lowercase, unique. A short random suffix is added if the name is taken. Never changes after creation, so shared links keep working. |

**Basic details**

| Field                               | Type                             | Required | Default | Purpose                                                                    |
| ----------------------------------- | -------------------------------- | -------- | ------- | -------------------------------------------------------------------------- |
| `name`                              | String (max 150)                 | Yes      |         | Event title.                                                               |
| `description`                       | String (max 2000)                | No       |         | Short description.                                                         |
| `category`                          | String                           | No       |         | e.g. Workshop, Conference, Hackathon.                                      |
| `date`                              | Date                             | Yes      |         | Event day, stored as midnight UTC. Used to split upcoming and past events. |
| `startTime`                         | String `HH:mm`                   | Yes      |         | Start time.                                                                |
| `endTime`                           | String `HH:mm`                   | Yes      |         | End time. Must be after `startTime` (checked in the API).                  |
| `mode`                              | String enum `online` / `offline` | Yes      |         | Decides whether `venue` or `meetingLink` is required.                      |
| `venue`                             | String                           | No       |         | Address or place name for offline events.                                  |
| `meetingLink`                       | String                           | No       |         | Join link for online events.                                               |
| `organizer.name`, `organizer.email` | String                           | No       |         | Organizer details shown on the page.                                       |
| `contact.email`, `contact.phone`    | String                           | No       |         | Contact information shown on the page.                                     |

**Media**

| Field           | Type     | Required | Default | Purpose                                                   |
| --------------- | -------- | -------- | ------- | --------------------------------------------------------- |
| `bannerUrl`     | String   | No       |         | Hero banner (Cloudinary URL, set by the upload pipeline). |
| `logoUrl`       | String   | No       |         | Event logo (Cloudinary URL, set by the upload pipeline).  |
| `galleryUrls`   | [String] | No       | `[]`    | Extra event images. _Bonus._                              |
| `promoVideoUrl` | String   | No       |         | Promotional video link. _Bonus._                          |

**Publishing**

| Field                            | Type                                                       | Required | Default | Purpose                                                                                                                                                                                     |
| -------------------------------- | ---------------------------------------------------------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`                         | String enum `draft` / `published` / `closed` / `cancelled` | No       | `draft` | `draft` = not public (this is also "unpublished"). `published` = public and accepting registrations. `closed` = page still public but registration is shut. `cancelled` = event called off. |
| `takedown.isTakenDown`           | Boolean                                                    | No       | `false` | Set by the platform admin to hide a reported event. _Bonus._                                                                                                                                |
| `takedown.reason`, `takedown.at` | String, Date                                               | No       |         | Why and when it was taken down.                                                                                                                                                             |

**Registration rules**

| Field                    | Type              | Required | Default                                                 | Purpose                                            |
| ------------------------ | ----------------- | -------- | ------------------------------------------------------- | -------------------------------------------------- |
| `registrationStart`      | Date              | No       |                                                         | Registration opens at this time.                   |
| `registrationEnd`        | Date              | No       |                                                         | Registration closes automatically after this time. |
| `maxRegistrations`       | Number (min 1)    | No       |                                                         | Overall cap across all ticket categories.          |
| `registeredCount`        | Number (min 0)    | No       | `0`                                                     | Running total. Changed only by atomic `$inc`.      |
| `ticketCategories`       | [ticket category] | No       | `[]`                                                    | See below.                                         |
| `formFields`             | [form field]      | No       | Name, Email, Phone                                      | See below.                                         |
| `landingPage`            | landing page      | No       | Classic template, default theme, hero + about + contact | See below.                                         |
| `createdAt`, `updatedAt` | Date              | Auto     |                                                         | `timestamps: true`.                                |

**Method:** `event.getRegistrationState()` returns `{ open, reason }`. `reason` is one of `unavailable`, `closed`, `not_started`, `ended`, `sold_out`, or `null` when open. The public page and the register endpoint both call it, so the two can never disagree.

#### Embedded: ticket category (`ticketCategories[]`)

Keeps its own `_id`, because registrations point at it.

| Field         | Type           | Required | Default | Purpose                                                                          |
| ------------- | -------------- | -------- | ------- | -------------------------------------------------------------------------------- |
| `name`        | String         | Yes      |         | e.g. General, Student Pass, VIP.                                                 |
| `description` | String         | No       |         | Who the category is for.                                                         |
| `quantity`    | Number (min 1) | Yes      |         | Seats available in this category.                                                |
| `registered`  | Number (min 0) | No       | `0`     | Seats taken. Remaining = `quantity - registered`. Changed only by atomic `$inc`. |

#### Embedded: form field (`formFields[]`)

| Field         | Type                                   | Required | Default | Purpose                                                                                                                    |
| ------------- | -------------------------------------- | -------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| `key`         | String                                 | Yes      |         | Machine name built from the label (e.g. `college_name`). Unique within the event. It is the key in `Registration.answers`. |
| `label`       | String                                 | Yes      |         | Text the participant sees.                                                                                                 |
| `type`        | String enum                            | Yes      |         | `text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`.                                   |
| `isRequired`  | Boolean                                | No       | `false` | Mandatory or optional.                                                                                                     |
| `placeholder` | String                                 | No       |         | Hint text.                                                                                                                 |
| `options`     | [String]                               | No       | `[]`    | Choices for `dropdown`, `radio` and `checkbox`.                                                                            |
| `min`, `max`  | Number                                 | No       |         | Min and max length for text types, or min and max value for `number`. _Custom rules are a bonus._                          |
| `mapsTo`      | String enum `name` / `email` / `phone` | No       |         | Copies this answer to `Registration.name/email/phone` so it can be searched and used for the confirmation email.           |
| `locked`      | Boolean                                | No       | `false` | Cannot be deleted or made optional. Full Name and Email are locked.                                                        |

Default fields for every new event: **Full Name** (required, locked), **Email** (required, locked), **Phone** (optional).

#### Embedded: landing page (`landingPage`)

| Field                   | Type                    | Default              | Purpose                                                       |
| ----------------------- | ----------------------- | -------------------- | ------------------------------------------------------------- |
| `template`              | String enum (`classic`) | `classic`            | Which layout the renderer uses. More templates are a bonus.   |
| `theme.primaryColor`    | String (hex)            | `#4f46e5`            | Buttons, links and accents.                                   |
| `theme.backgroundColor` | String (hex)            | `#ffffff`            | Page background.                                              |
| `theme.textColor`       | String (hex)            | `#111827`            | Body text.                                                    |
| `theme.fontFamily`      | String enum             | `Inter`              | One of `Inter`, `Poppins`, `Playfair Display`, `Roboto Slab`. |
| `sections`              | [section]               | hero, about, contact | Ordered list. **Array order is page order.**                  |

#### Embedded: section (`landingPage.sections[]`)

| Field     | Type          | Required | Default | Purpose                                                                                              |
| --------- | ------------- | -------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `id`      | String (UUID) | Yes      |         | Stable id for React keys and edits. Generated by the server.                                         |
| `type`    | String enum   | Yes      |         | `hero`, `about`, `highlights`, `schedule`, `speakers`, `sponsors`, `venue`, `faqs`, `contact`.       |
| `enabled` | Boolean       | No       | `true`  | Hide a section without deleting its content.                                                         |
| `data`    | Mixed         | No       | `{}`    | Content. Shape depends on `type` (below). Validated by Zod, since Mongoose can't check Mixed fields. |

| Type         | `data`                                                    |
| ------------ | --------------------------------------------------------- |
| `hero`       | `{ heading, subheading, ctaText }`                        |
| `about`      | `{ title, body }`                                         |
| `highlights` | `{ title, items: [{ title, description }] }`              |
| `schedule`   | `{ title, items: [{ time, title, description }] }`        |
| `speakers`   | `{ title, items: [{ name, role, bio, photoUrl }] }`       |
| `sponsors`   | `{ title, items: [{ name, tier, logoUrl, websiteUrl }] }` |
| `venue`      | `{ title, address, mapLink, directions }`                 |
| `faqs`       | `{ title, items: [{ question, answer }] }`                |
| `contact`    | `{ title, email, phone, note }`                           |

### `Registration`

One document per participant per event. Collection: `registrations`. Indexes: `registrationId` (unique), `{ eventId, email }` (unique), `{ eventId, createdAt: -1 }`, `{ orgId, createdAt: -1 }`.

| Field                    | Type                                      | Required | Default   | Purpose                                                                                               |
| ------------------------ | ----------------------------------------- | -------- | --------- | ----------------------------------------------------------------------------------------------------- |
| `registrationId`         | String                                    | Yes      |           | Human-readable unique id such as `EVT-A8K2P9`.                                                        |
| `eventId`                | ObjectId → `Event`                        | Yes      |           | Event registered for.                                                                                 |
| `orgId`                  | ObjectId → `Organization`                 | Yes      |           | Owner of the event, duplicated for fast ownership checks and the dashboard.                           |
| `ticketCategoryId`       | ObjectId                                  | Yes      |           | The chosen `Event.ticketCategories._id`.                                                              |
| `ticketCategoryName`     | String                                    | Yes      |           | Snapshot of the category name, so renaming a category later doesn't rewrite history.                  |
| `name`                   | String                                    | Yes      |           | Copied from the field with `mapsTo: "name"`. Used for search.                                         |
| `email`                  | String                                    | Yes      |           | Copied from the field with `mapsTo: "email"`. Lowercased. Used for search and the confirmation email. |
| `phone`                  | String                                    | No       |           | Copied from the field with `mapsTo: "phone"`. Used for search.                                        |
| `answers`                | Mixed                                     | No       | `{}`      | Every submitted form value, keyed by `formFields[].key`. Feeds the details view and the CSV export.   |
| `emailStatus`            | String enum `pending` / `sent` / `failed` | No       | `pending` | Result of the confirmation email. A failed email never undoes a registration.                         |
| `createdAt`, `updatedAt` | Date                                      | Auto     |           | `createdAt` drives the date filter and the recent-registrations list.                                 |

---

## How the landing page works

The landing page is stored as data, not code. Organizers fill in forms, and one React component turns the data into a page.

- `event.landingPage` holds the `template`, the `theme` and an ordered `sections` array. Every new event starts with a hero, about and contact section filled from the event details.
- **Editing** is done through the landing page API: theme changes, replacing the section list (add, remove, reorder and edit in one call), or editing a single section. **Reorder** is a new array order, **remove** is leaving a section out, **add** is sending a section without an `id`.
- **Hiding** a section sets `enabled: false` and keeps its content. The public API returns only enabled sections.
- **Images** inside sections (speaker photos, sponsor logos) are uploaded first through `POST /event/:id/landing-page/images`, and the returned URL is placed in the item. Unused images are cleaned up on save.
- **Validation** is per section type, so a bad speaker or FAQ item is rejected with a precise `path` such as `body.sections.2.data.items.0.name`.
- One `<EventPage event landingPage />` component _(client, planned)_ renders the page. It applies the theme as CSS variables, maps each section `type` to a component, and always renders the registration block (ticket picker, dynamic form, remaining seats) after the hero. Section text is rendered as plain text.
- The **builder** _(client, planned)_ shows editing forms on the left and a live `<EventPage>` preview on the right, both fed by the same React state.
- The **public page** `/event/:slug` fetches the saved data from `GET /public/event/:slug` and renders the same component. Draft events return 404 publicly. The dashboard preview route is how an organizer sees a draft.

---

## Features

Legend: ✅ done, 🚧 in progress, ⬜ not started.

### Core

| #   | Module                                                                          | API | Client |
| --- | ------------------------------------------------------------------------------- | --- | ------ |
| 1   | Organization registration and authentication                                    | ✅  | ⬜     |
| 2   | Organization dashboard                                                          | ✅  | ⬜     |
| 3   | Event creation (details, banner and logo upload)                                | ✅  | ⬜     |
| 4   | Landing page builder (theme, sections, section images)                          | ✅  | ⬜     |
| 5   | Dynamic registration form builder                                               | ✅  | ⬜     |
| 6   | Ticket categories and capacity                                                  | ✅  | ⬜     |
| 7   | Publishing and public link                                                      | ✅  | ⬜     |
| 8   | Participant registration (ID, confirmation lookup, email)                       | ✅  | ⬜     |
| 9   | Event management dashboard (participants, search, filters, CSV, cancel, delete) | ⬜  | ⬜     |
| 11  | UI/UX (responsive, loading, empty and error states)                             | n/a | ⬜     |

### Foundation

| Item                                              | Status |
| ------------------------------------------------- | ------ |
| Express server, error handling, 404, health check | ✅     |
| Database models                                   | ✅     |
| Session-based auth with rotating refresh tokens   | ✅     |
| Zod request validation                            | ✅     |
| Image upload pipeline (Cloudinary)                | ✅     |
| Rate limiting on public write routes              | ✅     |
| Email transporter and confirmation email          | ✅     |
| Seed script                                       | ⬜     |

### Bonus

| Item                                                                        | Status |
| --------------------------------------------------------------------------- | ------ |
| Admin panel                                                                 | ⬜     |
| QR code ticket download                                                     | ⬜     |
| Registrations-over-time chart                                               | ⬜     |
| Drag-and-drop section reordering (API supports any order; needs the client) | ⬜     |
| Extra landing page templates                                                | ⬜     |
| File-upload form field                                                      | ⬜     |
| Multiple event images and promo video                                       | ⬜     |
| Custom validation rules (min/max)                                           | ✅     |
| Tests                                                                       | ⬜     |

### Skipped

_(Nothing skipped yet. Anything left out will be listed here with the reason.)_

---

## Test credentials

_(To be added after the seed script is written.)_

| Role             | Email | Password |
| ---------------- | ----- | -------- |
| Organization     | TBD   | TBD      |
| Admin (if built) | TBD   | TBD      |

---

## Assumptions

1. One registration per email address per event (enforced by a unique index).
2. An event belongs to exactly one organization, and an organization has exactly one login.
3. Event dates are stored as midnight UTC and times as entered. There is no time zone conversion. "Today" for upcoming/past is the current UTC day.
4. Events can be created with a past date, so past events can be created and listed.
5. Events can't cross midnight: the end time must be later than the start time on the same day.
6. **Dashboard definitions:**
   - _Total events_ counts every event, whatever its status.
   - _Active_ means published or registration-closed, and the date is today or later.
   - _Upcoming_ means not cancelled and the date is today or later (drafts included).
   - _Past_ means not cancelled and the date is before today.
   - Cancelled events appear in the total only.
7. "Unpublish" returns an event to `draft`. "Close registrations" keeps the page public but stops new sign-ups. "Cancel" marks the event `cancelled` and hides it from the public.
8. A new event starts as a `draft`. The slug is generated once and never changes.
9. There is a single version of the landing page. Saving changes to a published event updates the live page immediately.
10. Each section type can appear at most once on a landing page. The hero section is required and can't be disabled. The server does not force the hero to be first; the array order is the display order.
11. The registration form and ticket picker are always shown on the landing page and are not removable sections.
12. Full Name and Email are always collected, because they are needed for search and for the confirmation email.
13. A failed confirmation email does not undo a successful registration. It is recorded in `emailStatus`.
14. A registration can only be created when `getRegistrationState().open` is true and the chosen category still has seats.
15. Sign-up does not log the user in. They sign in afterwards.
16. Uploaded images are limited to JPEG, PNG and WebP, at most 2 MB each. SVG is not accepted because it can carry scripts.
17. An event has at most 10 ticket categories. Category names are unique within an event, ignoring upper/lower case.
18. A category's quantity can't be lowered below the seats already taken, and a category with registrations can't be deleted. A published or closed event must keep at least one category.
19. The overall cap (`maxRegistrations`) is separate from the category quantities and does not have to equal their sum. Seats left on the public page are the smaller of the category's remaining seats and the event's remaining seats.
20. Registration start and end are exact moments (date-time with a time zone). The end is not forced to be before the event date, so organizers can allow on-the-day sign-ups.
21. Form field keys are generated by the server and never change, because they are the keys inside every registration's `answers`.
22. A form has at most 30 fields. Once people have registered, fields can't be removed or changed to a different type.
23. Publishing needs at least one ticket category, a registration end date that hasn't passed and a landing page hero heading. A registration window that hasn't opened yet is fine.
24. "Close registrations" keeps the page public. "Reopen" is checked like "publish". "Unpublish" returns the event to `draft` and keeps existing registrations.
25. Only `published` and `closed` events are public. Draft, cancelled and taken-down events return `404` on the public page, the same as a link that never existed.
26. The online meeting link is never shown on the public page. It is sent to registered participants by email.
27. Registration is open when the event is published, inside the registration window and has seats left. The same function decides this for the public page and for the registration endpoint.
28. Cancelling and deleting an event are part of event management (module 9), not publishing.
29. Landing page text is plain text. The server trims and length-limits it but does not sanitize HTML, so the client must never render it as HTML.
30. Images used in landing page sections must have been uploaded by the same organization (they live under `events/<orgId>/`). Images that were uploaded but never saved into a section are not cleaned up automatically.
31. A published or closed event must keep a non-empty hero heading, so editing the landing page can't blank a live page.
32. Registration confirmation lookups use the registration id alone and return no personal data, so the id works as the participant's proof of registration without exposing their details.

---

## Known issues and limitations

- The React client is not built yet, so every feature is currently usable only through the API.
- The server needs a MongoDB replica set (see [Getting started](#getting-started)). A standalone local `mongod` fails on sign-up, login and registration.
- If the client and API are deployed on different sites, the refresh cookie needs `COOKIE_CROSS_SITE=true`, and some browsers block third-party cookies. The safer option is to serve the API under the client's domain (for example a Vercel rewrite for `/api`).
- The client must serialise refresh requests. Parallel refreshes with the same token revoke the session by design.
- The dashboard's "today" boundary uses UTC, so it changes at 05:30 IST rather than midnight local time.
- A deleted event's registrations would show `event: null` in the dashboard's recent registrations. Event deletion will remove its registrations when it is built.
- Events of an organization that is deactivated by the admin stay public until the admin panel (bonus) is built. Taking down a single event already works.
- The public event endpoint has no rate limit of its own yet. Registration (30 per IP per 15 minutes), sign-up and login are limited.
- Two simultaneous `PUT .../landing-page/sections` requests follow last-write-wins. Editing a single section with `PATCH` is safer for autosave.
- Images uploaded to the landing page images endpoint but never saved into a section stay in Cloudinary. A scheduled cleanup of `events/*/landing/` could be added later.
- Organizers can't yet list or export participants, or cancel and delete events (module 9).
- There are no automated tests in the repository yet.

---
