# FRAME EXTRACTOR — FULLY ONLINE WEB APP REQUIREMENTS

## 1. Non-Negotiable Requirement

Frame Extractor must be a **100% online web application**.

The user experience must require:

- No software installation
- No desktop application
- No browser extension
- No local FFmpeg installation
- No Python installation
- No command-line interaction
- No technical setup

The user should only need:

**A modern web browser + a YouTube URL.**

The complete workflow must happen through the hosted web application.

---

# 2. Online Architecture

Use a cloud-based architecture:

```text
USER'S BROWSER
      │
      │ HTTPS
      ▼
FRONTEND WEB APP
      │
      │ API
      ▼
CLOUD BACKEND
      │
      ├── Job Queue
      │
      ├── Video Acquisition
      │
      ├── FFmpeg Processing
      │
      ├── Frame Extraction
      │
      ├── Thumbnail Generation
      │
      └── ZIP Generation
      │
      ▼
TEMPORARY CLOUD STORAGE
      │
      ▼
DOWNLOAD
      │
      ▼
USER'S BROWSER
```

The browser is responsible only for:

- UI
- configuration
- API requests
- progress display
- preview rendering
- downloading the final ZIP

The browser should **not** be responsible for heavy video processing.

---

# 3. Hosting

Deploy the frontend and backend to cloud infrastructure.

The application must work through a normal public HTTPS URL such as:

```text
https://frame-extractor.example.com
```

The exact deployment platform can be selected based on the implementation environment.

The important requirement is that the application is remotely hosted and accessible from any supported device.

---

# 4. Frontend

The frontend should be deployed as a production web application.

Recommended:

```text
React
TypeScript
Vite
Tailwind CSS
```

The frontend must not require any local dependencies after deployment.

A user opening the website should immediately see the application.

---

# 5. Backend

The backend must also be cloud-hosted.

Recommended:

```text
Node.js
TypeScript
Fastify or Express
```

The backend handles all computationally expensive operations.

Responsibilities:

```text
URL validation
Video acquisition
Video metadata
Frame extraction
Image conversion
Thumbnail generation
ZIP generation
Job management
Temporary storage
Cleanup
```

---

# 6. FFmpeg

FFmpeg is still allowed and recommended, but it must exist **inside the cloud processing environment**, not on the user's computer.

For example:

```text
Cloud Worker
    ↓
FFmpeg
    ↓
Extract frames
```

The user must never see or interact with FFmpeg.

Do not require:

```text
brew install ffmpeg
apt install ffmpeg
download ffmpeg
```

on the user's machine.

---

# 7. Background Processing

Video processing must not block a normal web request.

Use asynchronous jobs.

Flow:

```text
Browser
   │
   │ POST /api/extractions
   ▼
API Server
   │
   │ create job
   ▼
Job Queue
   │
   ▼
Worker
   │
   ├── Acquire video
   ├── Inspect video
   ├── Extract frames
   ├── Generate thumbnails
   └── Create ZIP
   │
   ▼
Cloud Storage
   │
   ▼
Job marked COMPLETE
   │
   ▼
Browser receives result
```

---

# 8. Job Queue

Use a cloud-compatible queue.

Possible implementation:

- Redis + BullMQ
- managed queue service
- cloud task queue
- equivalent background-job infrastructure

For the MVP, a simple queue can be used if the hosting environment supports persistent background workers.

Do not depend on a single long-running HTTP request.

---

# 9. Cloud Storage

Temporary processing files should use cloud storage when appropriate.

Example:

```text
Storage
│
├── jobs/
│   └── {jobId}/
│       ├── source/
│       ├── frames/
│       ├── thumbnails/
│       └── result.zip
```

Files should have expiration/cleanup policies.

The application should not permanently retain user videos by default.

---

# 10. Download Flow

When processing completes:

```text
Worker
   ↓
ZIP generated
   ↓
Cloud Storage
   ↓
Signed download URL
   ↓
Browser
```

The browser downloads the ZIP directly.

Do not unnecessarily route large ZIP files through the API server.

---

# 11. Temporary File Policy

User videos and generated frames should be treated as temporary processing assets.

Default lifecycle:

```text
Upload/acquisition
       ↓
Processing
       ↓
Preview
       ↓
ZIP download
       ↓
Automatic expiration
```

Recommended default:

**Delete job assets after 1 hour.**

The exact duration should be configurable.

If the user closes their browser, the backend should still clean up the job.

---

# 12. No Local Processing Requirement

The application must NOT assume the user has:

- FFmpeg
- Node.js
- Python
- Docker
- yt-dlp
- ImageMagick
- unzip/zip CLI tools

All processing dependencies belong to the cloud environment.

---

# 13. Device Support

The website should work from:

### Desktop

Chrome  
Edge  
Firefox  
Safari

### Tablet

iPadOS  
Android tablets

### Mobile

iOS Safari  
Android Chrome

Desktop is the primary UX target, but the application should remain usable on mobile.

---

# 14. Browser Requirement

The user should be able to open:

```text
https://frame-extractor.example.com
```

and immediately use the application.

No:

```text
npm install
pip install
terminal
extension
desktop app
download
setup wizard
```

---

# 15. Processing Limits

Because the application is cloud-hosted, processing limits are required.

MVP:

```text
Maximum video duration: 30 minutes
Maximum frames: 500
Maximum concurrent jobs: configurable
Maximum output size: configurable
Maximum processing time: configurable
```

Display limits in the UI before extraction.

Example:

> Maximum 500 frames per extraction.

---

# 16. Cloud Cost Protection

The backend must protect against accidentally expensive jobs.

Implement:

### Maximum duration

Reject videos longer than the configured limit.

### Maximum frame count

Prevent unlimited frame extraction.

### Maximum output size

Stop jobs that exceed the allowed output size.

### Concurrent job limit

Limit simultaneous FFmpeg processes.

### Rate limiting

Limit excessive requests from the same client/IP.

### Automatic cleanup

Delete abandoned processing data.

---

# 17. Progress Updates

The web app should receive real-time or near-real-time status updates.

Preferred:

```text
WebSocket
```

or:

```text
Server-Sent Events
```

Acceptable MVP:

```text
HTTP polling every 1–2 seconds
```

Example:

```text
Extracting frames

87 / 150

58%
```

When the worker knows the exact progress.

Otherwise:

```text
Extracting frames...
```

with an indeterminate animation.

Never fabricate percentages.

---

# 18. User Session

The MVP does not necessarily require user accounts.

A user can create an extraction job anonymously.

Use a secure temporary session/job token so that users can only access their own processing jobs.

Future version can add:

```text
Sign in
History
Saved reference packs
Cloud storage
Projects
Billing
```

Do not require authentication for the first version unless necessary for infrastructure/security.

---

# 19. Recommended Online Product Flow

The complete experience should be:

### Landing

```text
FRAME EXTRACTOR

Turn YouTube videos into
reference image packs.

[ Paste YouTube URL ]

[ Extract Frames ]
```

### Configuration

```text
Video
────────────────────
YouTube URL

Extraction
────────────────────
Every 2 seconds

Output
────────────────────
JPG
High quality

Advanced
────────────────────
Start
End
Maximum width

[ Extract Frames ]
```

### Processing

```text
Preparing video...

Downloading
✓

Inspecting video
✓

Extracting frames
████████████░░░ 82%

Creating reference pack...
```

### Results

```text
150 Frames Extracted

[ Download ZIP ]

────────────────────

[IMG] [IMG] [IMG] [IMG]
[IMG] [IMG] [IMG] [IMG]
[IMG] [IMG] [IMG] [IMG]
```

---

# 20. Production Architecture

Recommended production architecture:

```text
                    INTERNET
                       │
                       ▼
                 CDN / HTTPS
                       │
              ┌────────┴────────┐
              ▼                 ▼
          FRONTEND           API SERVER
                                │
                         ┌──────┴──────┐
                         ▼             ▼
                       QUEUE         DATABASE
                         │
                         ▼
                    PROCESSING
                      WORKER
                         │
             ┌───────────┼───────────┐
             ▼           ▼           ▼
           FFmpeg     Thumbnails   ZIP
             │           │           │
             └───────────┼───────────┘
                         ▼
                   CLOUD STORAGE
                         │
                         ▼
                  SIGNED DOWNLOAD
                         │
                         ▼
                       USER
```

---

# 21. Database

A lightweight database should store job metadata rather than large media files.

Example:

```text
jobs
----
id
session_id
status
source_url
video_id
duration
method
interval
frame_count
format
quality
created_at
updated_at
expires_at
error_code
error_message
download_key
```

Do not store actual video/image binaries in the database.

---

# 22. Worker Architecture

Separate API and processing responsibilities.

```text
API SERVER

Receives requests
Creates jobs
Returns status
Generates download authorization


WORKER

Gets queued job
Downloads/acquires source
Runs FFmpeg
Generates images
Creates ZIP
Uploads result
Updates job status
Cleans temporary files
```

This allows the worker to scale independently from the frontend/API.

---

# 23. Scalability

The architecture should allow:

```text
1 worker
   ↓
3 workers
   ↓
10 workers
   ↓
many workers
```

without changing the user-facing application.

The queue should distribute jobs across available workers.

Do not architect the MVP around a single permanent processing process if the hosting platform can support scalable workers.

---

# 24. Failure Recovery

If a worker crashes:

```text
Job:
extracting
```

must not remain stuck forever.

Implement:

- job timeout
- worker heartbeat where appropriate
- retry for transient failures
- terminal failure state

Example:

```text
PROCESSING
    ↓
worker timeout
    ↓
retry
    ↓
PROCESSING
```

If retries fail:

```text
FAILED
```

with a friendly message.

---

# 25. Online Privacy

Default behavior:

- Do not permanently store source videos.
- Do not permanently store extracted frames.
- Do not expose job URLs publicly.
- Use temporary/signed download URLs.
- Automatically delete expired jobs.

Add a concise privacy note in the interface.

---

# 26. MVP Deployment Goal

The final MVP should be deployable as a single public web product.

The developer should be able to give the user:

```text
https://frame-extractor.example.com
```

and the user can immediately:

```text
Paste YouTube URL
        ↓
Configure
        ↓
Extract
        ↓
Preview
        ↓
Download ZIP
```

with **zero local setup**.

---

# 27. Important Constraint

Do not build a frontend-only fake implementation.

A successful MVP must process real videos through the cloud backend.

Do not use:

```text
fake progress
fake thumbnails
hardcoded frames
mock ZIP files
```

in the production flow.

Mocks are acceptable only during UI development/testing and must be replaced by the real pipeline.

---

# 28. Product Philosophy

The application should hide all technical complexity.

The user should think:

> "I have a video. I want reference images."

The application handles:

> URL → acquisition → decoding → frame selection → image encoding → thumbnails → ZIP → download.

The product should feel like a **one-purpose online tool for artists**, not an engineering dashboard.

---

# 29. Future SaaS Evolution

The architecture should leave room for:

```text
FREE
────
Limited extractions
Limited frames


PRO
────
Higher limits
4K output
More frames
Longer videos
Duplicate-frame removal


STUDIO
────
Projects
Shared reference packs
Team access
Cloud history
Advanced reference analysis
```

Do not implement billing in the MVP.

---

# 30. Final Technical Definition

**Frame Extractor is a cloud-hosted web application that accepts a YouTube URL, processes the video entirely on remote infrastructure, extracts user-selected frames, generates lightweight previews, packages the original-quality images into a ZIP, and provides the user with a browser-based download.**

The user's machine performs **no heavy video processing**.

The only required client-side capability is a modern web browser.