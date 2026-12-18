---
name: Content Addition / Update
about: Propose exam, syllabus, question, or job-alert content from an official source
title: "[CONTENT] "
labels: content
assignees: ''
---

> Per `docs/PRD.md` Section 0.4: Never invent exam data. Provide official sources or mark uncertain fields `TODO-CONTENT`.

## Content Type
- [ ] Exam / Syllabus (`exam.json`, `syllabus.json`)
- [ ] Questions / Notes
- [ ] Mock Test / PYP
- [ ] Current Affairs / Job Alert

## Official Source & Verification
- **Official Source URL / Notification:**
- **Last Verified Date (`YYYY-MM-DD`):**
- **Languages Included:** `en`, `hi` (or `lang_only` justification)
- **Uncertain Fields (`TODO-CONTENT`):**

## Review Checklist
- [ ] `npm run content:validate` passes
- [ ] No third-party test series content copied
- [ ] `status` set accurately (`draft` / `reviewed` / `published`)
