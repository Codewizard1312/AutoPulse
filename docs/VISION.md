# AutoPulse visual inspection — model card (experimental)
**Release:** tyre-texture-damage-v2 and warning-template-v1. **Scope:** demonstration, not validated road-vehicle diagnostic software.

## Data
The four JPEG contact sheets in training/ were created as original synthetic illustrations by image generation for AutoPulse. Each contains six labeled panels; a class label describes the intended generated appearance. They are not photographs of inspected real vehicles. The separate crack, clean and dashboard examples were generated previously for UI testing. Bulge and cut examples are withheld panels from the related multiclass training sheets, not independent photographs. Synthetic labels cannot establish real automotive accuracy or safety.

A public Zenodo tyre-defect dataset (https://zenodo.org/records/11381120) was researched but not acquired or used: the described classes are manufacturing defects rather than road-vehicle sidewall photo conditions. The limited synthetic approach is explicitly isolated for demo use.

## Model pipeline
- Browser decodes JPG/PNG/WebP (other browser-supported formats may decode) and bounds canvas to 480 pixels.
- Validate dimensions, contrast, average brightness and Laplacian detail.
- Tyre texture: select low-chroma dark rubber-like tiles; measure local dark-ridge strength, weak/strong ridge fraction, directional entropy, gradient and texture statistics. Combine tile quantiles.
- L2-regularized logistic regression trained reproducibly by training/train-tyre.mjs. Classifier uses image pixels, never file names. Five crop/brightness variants per source panel. Prototypes supply an approximate feature-distance rejection; not a reliable out-of-distribution guarantee.
- Output possible cracking, unflagged or inconclusive. Candidate regions show texture tiles, not confirmed crack bounding boxes. Unflagged means only model did not flag; never auto-selects a healthy observation.
- Warning recognition: color segmentation of bright red/amber pixels, connected components and template shape comparison. Supported candidate templates: check engine, oil pressure, battery charging and tyre pressure. For other symbols or ambiguous matches, request manual review. The check-engine sample is integration tested; the other templates do not have independently collected validation data.
- The additional multiclass model uses expanded appearance features and one-versus-rest classifiers for clean, cracking, bulge and cut patterns. Ambiguous bulge/cut matches are flagged as possible sidewall damage rather than naming an exact condition. No automatic internal-cord, tread-depth, tyre-pressure or roadworthiness inference. Manual review is mandatory.
- No exact fault diagnosis or mechanical repair claim.

## Evaluation
Run npm run train:vision. See training/tyre-training-report.json for exact leave-one-panel-out synthetic results. Groups are panels, variants stay within each group; panels on the same contact sheet are related, so this is not an independent statistical or real-world test.
The integration tests use three separate generated example images (cracking, no obvious cracking, check-engine) and blank-image rejection. The synthetic fixtures were used in development; they are not a blinded benchmark. No production diagnostic accuracy is claimed.

## Safety and assistance
A user must explicitly review each result before saving. A confirmed crack-like physical defect or critical manual warning triggers the health score override. A photo cannot establish safe operation; a warning symbol cannot establish the failed part. Warning lights may briefly illuminate for normal self-check. Follow the vehicle owner's manual and qualified mechanical inspection.
References: NHTSA TireWise (https://www.nhtsa.gov/vehicle-safety/tires); Mahindra example owner's manual warning lamps (https://mvault-cloudfront.mahindra.com/2025/08/26/Owners-Manuals/alturasg4/index.htm). Manufacturer-specific instructions take precedence.
The repair planning panel displays editable made-up demo cost assumptions in INR, not quotes or current market prices. For a warning light without diagnosed cause, only a diagnostic inspection scenario is shown. No raw uploads leave the browser; reviewed structured records are stored locally.
