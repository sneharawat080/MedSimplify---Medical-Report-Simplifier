# MedSimplify

MedSimplify is an educational medical-report literacy prototype. It helps a reader organize the numeric test results printed in their report before discussing them with a healthcare professional.

## Portfolio demo

- Load a clearly labeled synthetic sample, paste report text, or import TXT/text-based PDF (10 MB, 50 pages).
- Review and edit extracted text before converting it into structured rows.
- See original values, units, explicit report-provided reference intervals and original source lines.
- Filter results, review unparsed lines, find introductory glossary descriptions, and prepare questions for a clinician.
- Verify extracted values before downloading review notes.
- Clear all report content. The demo processes files in memory in the browser; no backend, accounts, API keys or cloud data storage are used.

This version is deterministic, not generative AI. It flags above/below/within the supplied interval only, never invents clinical thresholds, and does not diagnose, recommend treatment, or determine urgency. Missing or incompatible intervals are shown as needing review. Some report formats will require manual editing; image-only/scanned PDFs and OCR are not supported in the hosted demo. The synthetic sample is not a real person's report.

Use a format like `Hemoglobin | 13.4 | g/dL | 12.0–15.5` or `Hemoglobin: 13.4 g/dL (12.0–15.5)`. Qualitative results and incomplete lines remain available for manual review.

## Run locally

```bash
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## Deploy on Vercel

Import the repository, use the Vite preset with root directory `.`, build command `npm run build`, output directory `dist`. No environment variables are required. Vite bundles PDF.js and its worker locally. Only the new `web/` frontend is built into the hosted app.

## Original prototype

The previous Flask backend and HTML pages remain in the repository for historical reference. They are not included in the hosted build. The original OCR workflow requires Python and native Tesseract; it is separate from this demo and has not been clinically validated. Do not use the previous backend for real patient data or public deployment without reviewing its security, data-handling and medical logic.

## Medical and privacy limitations

Results are educational only and are not medical advice. A reference range does not determine overall health. Labs may use different units and ranges. Always review the original report and discuss interpretation with a qualified healthcare professional. This is not certified or HIPAA-compliant software; do not enter confidential patient data in a demonstration. Downloaded notes remain on the user's device. 

Reference: [MedlinePlus — How to Understand Your Lab Results](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/).
