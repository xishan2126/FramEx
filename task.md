# Frame Extractor — Product Specification & Execution Task

## 1. Product Overview

Build a web application called **Frame Extractor**.

The purpose of the application is to turn a YouTube video into a downloadable collection of still images/frames.

### Core use case

A user may be doing:

- 3D modeling
- Automotive modeling
- Product visualization
- Character/object modeling
- CAD/reference research
- Reverse engineering visual references
- Environment modeling
- Any workflow where multiple viewpoints of an object are needed

Instead of manually pausing a YouTube video and taking screenshots, the user should be able to:

1. Paste a YouTube URL.
2. Configure how frames should be extracted.
3. Start extraction.
4. See a preview of the resulting frames.
5. Download all frames as a ZIP file.

The product should feel like a **simple professional creative utility**, not a generic video downloader.

---

# 2. Core User Flow

## Step 1 — Landing Page

Display a clean, visually strong landing interface.

Primary headline:

**Extract Reference Frames From Any Video**

Supporting text:

**Turn a YouTube video into a clean set of reference images for modeling, design, research, and visual analysis.**

Primary input:

```text
Paste YouTube URL
```

Primary CTA:

```text
Extract Frames
```

Below the input, show a small example:

```text
youtube.com/watch?v=...
```

Include a subtle explanation:

> Best for collecting multiple viewpoints and visual references from videos.

---

# 3. Main Extraction Interface

After a valid YouTube URL is entered, show an extraction configuration panel.

## Required settings

### Extraction method

Give the user options such as:

- Every N seconds
- Number of frames
- Custom interval

Example:

```text
Extraction Method

○ Every 1 second
○ Every 2 seconds
○ Every 5 seconds
○ Every 10 seconds
○ Custom
```

Also allow:

```text
Extract 100 frames
```

when the user chooses frame count.

---

## Image format

Allow:

- JPG
- PNG
- WebP

Default:

**JPG**

JPG should be the default because the primary use case is reference images and it keeps ZIP files relatively small.

---

## Image quality

Provide a quality selector:

```text
Quality

Low
Medium
High
Maximum
```

Default:

**High**

If JPG is selected, expose an appropriate quality control internally.

---

## Maximum frames

Prevent accidental generation of enormous ZIP files.

Example:

```text
Maximum frames: 500
```

The interface should clearly communicate the limit.

If the requested extraction would exceed the limit, either:

- automatically cap it, or
- ask the user to reduce the extraction density.

Prefer a clear warning rather than silently producing an unexpected result.

---

# 4. Advanced Options

Create an expandable section:

**Advanced Options**

Potential options:

### Start time

```text
Start: 00:00:00
```

### End time

```text
End: 00:05:00
```

This allows users to extract only a particular section.

### Resize

Options:

```text
Original
1920px
1280px
1024px
720px
```

Default:

**Original**, where practical.

### Remove duplicate/similar frames

Optional toggle:

```text
Skip visually similar frames
```

This should be implemented only if it can be done reliably.

The purpose is to avoid a ZIP containing hundreds of nearly identical images.

---

# 5. Extraction Process

When the user clicks:

**Extract Frames**

the UI should transition into a processing state.

Show:

```text
Preparing video...

Downloading video...

Extracting frames...

Creating preview...

Creating ZIP...
```

Use a progress indicator.

Example:

```text
Extracting frames
██████████████░░░░░░ 72%

72 / 100 frames
```

If exact progress cannot be determined, use an indeterminate progress indicator rather than displaying fake percentages.

Never fake progress.

---

# 6. Frame Preview

After extraction completes, show a gallery.

Example:

```text
Extraction Complete

124 frames extracted

[ Download ZIP ]

--------------------------------

[frame] [frame] [frame] [frame]
[frame] [frame] [frame] [frame]
[frame] [frame] [frame] [frame]
```

Each frame card should optionally display:

```text
Frame 001
00:00:02
```

or:

```text
frame_001_00-00-02.jpg
```

Clicking a frame should open a larger preview/lightbox.

Allow the user to navigate between frames.

---

# 7. ZIP Download

The most important final action is:

**Download ZIP**

The ZIP should contain the extracted images.

Example ZIP structure:

```text
frame-extractor/
    frame_001_00-00-01.jpg
    frame_002_00-00-02.jpg
    frame_003_00-00-03.jpg
    frame_004_00-00-04.jpg
    ...
```

Filename convention:

```text
frame_{number}_{timestamp}.{extension}
```

Example:

```text
frame_001_00-00-05.jpg
frame_002_00-00-10.jpg
frame_003_00-00-15.jpg
```

Keep filenames filesystem-safe.

---

# 8. Optional Metadata

Include a small metadata file in the ZIP:

```text
metadata.txt
```

or:

```text
metadata.json
```

It should contain:

- Source URL
- Extraction date
- Extraction method
- Interval/frame count
- Image format
- Image quality
- Start time
- End time
- Number of frames generated

Example:

```json
{
  "source": "YouTube URL",
  "extractionMethod": "interval",
  "intervalSeconds": 5,
  "format": "jpg",
  "frameCount": 124
}
```

This makes the resulting reference pack more useful for professional workflows.

---

# 9. Design Direction

The UI should look like a modern creative/professional tool.

## Visual personality

Think:

- 3D artist utility
- design tool
- technical creative software
- clean SaaS
- minimal
- premium
- functional

Avoid:

- generic corporate SaaS styling
- excessive gradients
- excessive animations
- clutter
- huge amounts of explanatory text

## Theme

Use a dark-first interface.

Suggested visual direction:

- near-black background
- dark gray cards
- subtle borders
- high-contrast typography
- one strong accent color
- large rounded input
- clear CTA
- compact controls

Do not overdesign the application.

The user's primary task should always be obvious:

**Paste URL → Configure → Extract → Download**

---

# 10. Landing Page Layout

Recommended structure:

```text
------------------------------------------------

                 FRAME EXTRACTOR

       Extract reference frames from video.

     [ Paste YouTube URL                  ]

             [ Extract Frames ]

     Collect visual references for:
     3D modeling • Cars • Products • Design

------------------------------------------------
```

Once the URL is entered, expand into the configuration UI.

---

# 11. Responsive Design

The application must work well on:

- Desktop
- Laptop
- Tablet
- Mobile

Desktop should be the primary experience because the target users are likely working on creative/3D workflows.

On mobile:

- Stack configuration controls.
- Make the URL input full width.
- Keep the download CTA prominent.
- Use a 2-column or 1-column frame gallery depending on viewport width.

---

# 12. YouTube URL Validation

Accept common YouTube formats:

```text
https://www.youtube.com/watch?v=...
https://youtu.be/...
https://www.youtube.com/shorts/...
```

Reject clearly invalid URLs.

Show an inline error such as:

```text
Enter a valid YouTube URL.
```

Do not allow the extraction process to start until the URL is valid.

---

# 13. Backend Architecture

The application should have a real backend rather than attempting to perform heavy video processing entirely in the browser.

Recommended architecture:

```text
Frontend
   |
   | POST extraction request
   v
Backend API
   |
   v
Video acquisition
   |
   v
Temporary video file
   |
   v
Frame extraction
   |
   v
Image processing
   |
   v
ZIP generation
   |
   v
Temporary result
   |
   v
Frontend download
```

Use established video-processing tooling such as FFmpeg where appropriate.

The implementation should be designed so the heavy processing happens server-side.

---

# 14. Processing Pipeline

The backend should conceptually perform the following:

### Phase 1 — Validate

Validate:

- URL
- extraction settings
- requested frame count
- interval
- start/end timestamps
- output format

### Phase 2 — Acquire video

Obtain the source video through a compliant mechanism.

Do not assume every YouTube video is downloadable.

Handle:

- unavailable video
- private video
- age-restricted video
- region-restricted video
- network errors
- unsupported URL
- extraction failure

### Phase 3 — Inspect video

Determine:

- duration
- resolution
- frame rate
- available streams

### Phase 4 — Calculate extraction points

For interval extraction:

```text
0s
5s
10s
15s
20s
...
```

For frame-count extraction, distribute extraction points across the requested time range.

### Phase 5 — Extract frames

Use FFmpeg or an equivalent robust video-processing engine.

### Phase 6 — Encode images

Convert frames into:

- JPG
- PNG
- WebP

according to user settings.

### Phase 7 — Generate ZIP

Package the images.

### Phase 8 — Return result

Return:

- frame previews
- frame count
- ZIP download URL
- metadata

---

# 15. Job-Based Processing

Do not make the frontend wait on one long HTTP request.

Treat extraction as a job.

Example conceptual flow:

```text
POST /api/extract

        ↓

job_id returned

        ↓

Frontend polls job status

        ↓

GET /api/jobs/{job_id}

        ↓

processing

        ↓

completed

        ↓

download URL
```

This makes the architecture more reliable for longer videos.

---

# 16. Job States

Support states such as:

```text
queued
downloading
processing
packaging
completed
failed
```

Frontend should translate these into human-friendly messages.

Example:

```text
Downloading video
Extracting frames
Building reference pack
Complete
```

---

# 17. Temporary Storage

Do not permanently store user videos unless explicitly required.

Use temporary storage for:

- downloaded video
- extracted images
- ZIP file

Clean up temporary files after a reasonable period.

For example:

```text
Temporary job data expires after 1 hour.
```

The exact cleanup strategy can be adjusted based on deployment constraints.

---

# 18. Performance Requirements

Optimize for common use cases.

A user might request:

```text
5-minute video
1 frame every 2 seconds
```

which results in:

```text
150 frames
```

The application should handle this comfortably.

Avoid unnecessarily processing every video frame when only selected timestamps are required.

For interval-based extraction, use efficient seeking/extraction where practical.

---

# 19. Error Handling

Every failure should have a useful human-readable message.

Examples:

### Invalid URL

```text
That doesn't look like a valid YouTube URL.
```

### Video unavailable

```text
This video couldn't be accessed. It may be private, restricted, or unavailable.
```

### Processing failure

```text
We couldn't extract frames from this video.
Please try another video or reduce the extraction range.
```

### Too many frames

```text
This extraction would create too many images.
Increase the interval or reduce the selected time range.
```

### Large video

```text
This video is too large to process within the current limits.
Try extracting a shorter section.
```

Do not expose raw server errors or stack traces to the user.

---

# 20. Security

Implement basic security from the beginning.

### URL handling

Only allow supported YouTube URLs.

### SSRF protection

Do not allow arbitrary URLs to be passed into backend download mechanisms.

Only process validated YouTube URLs.

### File handling

Treat downloaded content as untrusted.

Use temporary directories.

Generate safe filenames.

Do not execute downloaded files.

### Resource limits

Enforce:

- maximum video duration
- maximum number of frames
- maximum output size
- maximum processing time

These limits prevent abuse and accidental server overload.

---

# 21. Abuse Prevention

Since video processing is computationally expensive, design the backend with basic protection.

Possible MVP controls:

- rate limiting
- per-job size limits
- maximum concurrent jobs
- maximum extraction count
- temporary file cleanup

Do not build an unlimited processing endpoint.

---

# 22. Copyright / Terms Notice

Add a small unobtrusive notice near the extraction controls:

> Use Frame Extractor only with videos you have permission to process. You are responsible for complying with applicable copyright laws and platform terms.

Do not make this the dominant part of the UI.

---

# 23. API Design

Use a clean API structure.

Example:

```text
POST /api/extract
```

Creates an extraction job.

Request concept:

```text
{
  youtubeUrl,
  extractionMethod,
  interval,
  frameCount,
  startTime,
  endTime,
  format,
  quality,
  maxWidth
}
```

Response:

```text
{
  jobId,
  status
}
```

Status endpoint:

```text
GET /api/jobs/:jobId
```

Response:

```text
{
  status,
  progress,
  currentStep,
  frameCount,
  frames,
  downloadUrl,
  error
}
```

Optional cleanup endpoint:

```text
DELETE /api/jobs/:jobId
```

---

# 24. Frontend State Model

The frontend should clearly distinguish:

```text
idle
configuring
queued
processing
completed
error
```

Do not mix processing state with configuration state.

The user should always know:

1. What is happening.
2. How many frames have been processed.
3. What they can do next.

---

# 25. Preview Strategy

Do not necessarily load the full-resolution images into the gallery.

Generate lightweight preview thumbnails for the UI.

Use:

```text
thumbnail → gallery
full-resolution image → ZIP
```

This keeps the interface responsive.

Clicking a thumbnail can load the higher-resolution version if available.

---

# 26. Extraction Presets

Add convenient presets.

Example:

### Quick Reference

```text
1 frame / 5 seconds
Medium quality
JPG
```

### Detailed Reference

```text
1 frame / 2 seconds
High quality
JPG
```

### Maximum Coverage

```text
1 frame / 1 second
High quality
JPG
```

These should simply populate the settings; users can still modify them.

---

# 27. Automotive / Modeling-Oriented UX

The product should subtly acknowledge its primary use case.

Use example copy such as:

```text
Build a reference sheet from a walkaround video.
```

Potential preset:

**Car Walkaround**

Example configuration:

```text
1 frame every 2 seconds
High quality
JPG
Full video
```

The UI should not become exclusively automotive-focused. Cars are the flagship use case, but the tool should work equally well for:

- motorcycles
- furniture
- electronics
- architecture
- industrial equipment
- characters
- props
- products

---

# 28. Future Features — Do NOT Prioritize for MVP

Keep the architecture extensible, but do not overbuild the first version.

Potential future features:

### Automatic best-frame selection

Use computer vision to remove redundant frames.

### Object-aware extraction

Detect the primary object and prioritize frames where it is visible.

### Contact sheet

Generate a single overview image containing all frames.

### Background removal

Optional AI background removal.

### Image similarity filtering

Remove near-identical frames.

### Multi-video extraction

Allow multiple URLs in one job.

### Reference board

Allow users to arrange extracted frames into a visual board.

### Camera-angle analysis

Potentially classify:

```text
front
rear
side
front 3/4
rear 3/4
top
interior
```

### 3D reference mode

Generate an organized reference sheet specifically for modeling workflows.

These are future features, not MVP requirements.

---

# 29. MVP Scope

The first working version must prioritize:

1. YouTube URL input.
2. URL validation.
3. Extraction settings.
4. Server-side video processing.
5. FFmpeg-based frame extraction.
6. Progress/status handling.
7. Frame preview gallery.
8. ZIP generation.
9. ZIP download.
10. Error handling.
11. Temporary-file cleanup.
12. Responsive UI.

Do not spend the majority of development time on authentication, billing, AI features, or social functionality.

---

# 30. Suggested Project Structure

Keep frontend and backend responsibilities clearly separated.

Conceptually:

```text
Frontend
├── Landing
├── ExtractionForm
├── Progress
├── FrameGallery
├── FrameViewer
└── DownloadResult

Backend
├── API
├── JobManager
├── VideoProcessor
├── FrameExtractor
├── ImageProcessor
├── ZipGenerator
└── CleanupManager
```

Use clean separation of concerns.

---

# 31. Development Execution Plan

Execute the project in the following order.

## Phase 1 — Project foundation

Set up:

- React frontend
- backend API
- development environment
- basic routing
- shared configuration

Confirm that the frontend can communicate with the backend.

---

## Phase 2 — UI

Build the complete UI first using mocked extraction data.

Implement:

- landing page
- URL input
- settings
- presets
- progress UI
- gallery
- download state
- error states

At this stage, use fake frame data if necessary.

The UI should already feel complete.

---

## Phase 3 — YouTube processing

Implement:

- YouTube URL validation
- video acquisition
- video metadata inspection
- error handling

Test with several publicly accessible videos.

---

## Phase 4 — FFmpeg extraction

Implement:

- interval extraction
- frame-count extraction
- start/end time
- JPG
- PNG
- WebP
- quality settings

Verify that timestamps and frame numbering are correct.

---

## Phase 5 — ZIP generation

Implement:

- image packaging
- metadata generation
- safe filenames
- ZIP download
- cleanup

---

## Phase 6 — Job processing

Implement:

- job IDs
- status states
- progress
- polling
- failure recovery
- cleanup

---

## Phase 7 — Performance testing

Test:

### Small

```text
1-minute video
1 frame / 5 sec
```

### Medium

```text
5-minute video
1 frame / 2 sec
```

### Larger

```text
15-minute video
1 frame / 5 sec
```

Measure:

- processing time
- memory consumption
- output size
- frontend responsiveness

---

## Phase 8 — Edge cases

Test:

- invalid URL
- private video
- unavailable video
- very short video
- long video
- unsupported URL
- video with unusual resolution
- no audio
- vertical video
- YouTube Short
- very high-resolution video
- extraction range larger than video duration
- request exceeding maximum frame limit

---

## Phase 9 — UX polish

After functionality works:

- improve spacing
- improve loading states
- improve errors
- improve gallery
- add keyboard accessibility
- improve mobile layout
- add subtle animations
- ensure buttons have clear states

Do not add visual effects merely for decoration.

---

# 32. Acceptance Criteria

The application is considered successful when a user can:

### Input

- Open the website.
- Paste a valid YouTube URL.
- Receive validation feedback for invalid URLs.

### Configure

- Choose extraction interval or frame count.
- Choose image format.
- Choose quality.
- Optionally specify start/end times.

### Process

- Start extraction.
- See a meaningful processing state.
- See progress when measurable.
- Receive a clear error if processing fails.

### Review

- See extracted frame thumbnails.
- See frame count.
- Open individual frames in a larger preview.

### Export

- Click Download ZIP.
- Receive a ZIP containing the extracted images.
- See organized filenames.
- Optionally receive extraction metadata inside the ZIP.

### Reliability

- Temporary processing files are cleaned up.
- The backend enforces reasonable resource limits.
- Invalid or inaccessible videos do not crash the application.
- Raw server errors are never exposed to the user.

---

# 33. Definition of Done

Do not consider the MVP complete merely because the UI renders.

The complete implementation requires a functional end-to-end path:

```text
YouTube URL
      ↓
Validation
      ↓
Extraction configuration
      ↓
Job creation
      ↓
Video acquisition
      ↓
FFmpeg frame extraction
      ↓
Image processing
      ↓
Preview generation
      ↓
ZIP generation
      ↓
Download
```

The system should work with real videos, not only mocked data.

---

# 34. Important Implementation Principle

Prioritize a reliable simple workflow over excessive features.

The ideal first version should feel like:

> **Paste → Extract → Preview → Download**

The user should not need to understand codecs, FFmpeg, video formats, frame rates, or technical processing details.

All technical complexity should remain behind the interface.

---

# 35. Final Agent Instruction

Build the MVP end-to-end.

Do not stop after creating the frontend.

Do not use placeholder extraction functionality in the final implementation.

Implement the actual backend processing pipeline and ZIP generation.

If a specific YouTube acquisition mechanism has limitations due to platform restrictions, design the system to fail gracefully and communicate the limitation clearly rather than pretending the extraction succeeded.

After implementation, test the full workflow and fix obvious issues before considering the project complete.

Keep the codebase modular so future features such as automatic duplicate-frame removal, contact sheets, object detection, and modeling-specific reference packs can be added later.

The primary success metric is simple:

**A user pastes a YouTube URL and ends up with a useful ZIP of organized reference images with minimal effort.**