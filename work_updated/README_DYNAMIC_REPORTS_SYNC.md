# CALIBER - Perform Calibration / Reports Management Exact Mapping

## What is fixed

Perform Calibration is the single source of truth for instrument categories, models, and instruments.
Reports Management reads the same persisted category/model/instrument data.

### Dynamic behavior
- Add a new instrument in Perform Calibration -> appears in the correct category in Reports Management.
- Add a model inside a category in Perform Calibration -> appears in the same category in Reports Management.
- Add a new instrument category -> appears in Reports Management automatically.
- Add a category logo/icon -> Reports Management uses the same logo/icon.
- Delete a custom category -> it disappears from both views.
- Delete a model -> it disappears from the model list unless an existing instrument still references that model.
- Model-wise report cards are generated from the live category/model mapping, not a hard-coded report model list.
- All categories use the same mapping logic; Signal Generators are not special-cased.

## Shared storage
The frontend fallback persistence uses:
- `calibration_instruments`
- `calibration_custom_categories`
- `calibration_models`

When a backend API is available, API data is merged with the local master data so locally-added records are not lost when the demo backend does not persist them.

## Run
```bash
cd app
npm install
npm run dev
```
