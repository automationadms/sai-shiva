# CALIBER - Dynamic Reports Mapping Update

This version updates **Reports Management** so the model-wise report pages are driven by the same instrument inventory used by Instrument Management.

## Behavior

- Reports Management reads `calibration_instruments` from localStorage and merges it with the API inventory when IDs are different.
- Instrument categories are still dynamic and include custom categories stored in `calibration_custom_categories`.
- The number of models shown inside a category is derived from the actual instrument records in that category.
- Hard-coded fallback model lists were removed from Reports Management.
- A model card is created only when that model exists on an instrument in Instrument Management.
- Model-management data is used only to enrich manufacturer information for an existing model; it does not create extra model cards.
- Each model card continues to expose `cal_report.xlsx` and `raw_data.xlsx` actions.
- Custom category logos/icons are retained on the Reports Management category pages.

## Important

The frontend still uses the existing API fallback architecture in `src/services/api.js`. When a real backend is connected, `/instruments`, `/models`, and `/reports` should return the production data.
