# GeoAssets v1.0 — DRAFT, not released

Prepared 2026-12-22 from commit `3816cdc`. The date and final commit are filled in at release. Test cases: [TEST_CASES_v1](../05-quality/TEST_CASES_v1.md). Status: [NOT READY](READINESS_v1.0.md).

## Features delivered

- F-01 Sign in and sign out (T-05, T-16; TC-01 to TC-06)
- F-02 Manage user accounts (T-07, T-23; TC-07 to TC-15)
- F-03 Manage categories (T-08, T-22; TC-16 to TC-22)
- F-04 Register an asset (T-09, T-11, T-19; TC-23 to TC-31)
- F-05 Nearby-asset warning (T-10, T-11, T-13, T-19; TC-32 to TC-39)
- F-06 Edit an asset (T-13, T-19; TC-40 to TC-45)
- F-07 Delete an asset (T-13, T-18; TC-46 to TC-49)
- F-08 Asset map (T-12, T-17; TC-50 to TC-53)
- F-09 Asset list (T-12, T-17; TC-54 to TC-55)
- F-10 Search and filters (T-12, T-17; TC-56 to TC-62)
- F-11 Asset details (T-12, T-18; TC-63 to TC-64)
- F-12 Dashboard (T-14, T-21; TC-65 to TC-67)
- F-13 Language and direction (T-15; TC-68 to TC-71)
- F-14 Use the device location (Could) (T-20; TC-72 to TC-75)
- F-15 Take the photo with the camera (Could) (T-20; TC-76)

## Not in this release

- Search relevance ranking (F-5 of the peer review): out of scope unless the BO approves it (DEC-94).
- Every feature in the approved Business Analysis is included.

## Known issues and limits

- Tested on desktop Edge, Chrome and Firefox. A real phone is not tested yet.
- **Safari is not tested**, because no Apple device was available. It may differ in the calendar, the camera and the certificate. Use Chrome, Edge or Firefox (DEC-99).
- For one computer and its local network. The database password is a known local one and must be replaced before any wider deployment (DEC-96).
- The packaged image is for 64-bit Intel and AMD processors. On others, build from the source.
- `react-leaflet` has an unusual licence (Hippocratic-2.1) with conditions on use: see `THIRD_PARTY_NOTICES.md`.
- The map needs internet access for OpenStreetMap tiles, unless another tile source is set in `.env`.
- On Windows and macOS (Docker Desktop), all devices that use the HTTPS address share the limit of 100 failed sign-ins in 15 minutes.
- With the phone (HTTPS) setting, sign-in works only at the address in `APP_ORIGIN`.

## How to run

Follow `INSTALL.md` (Arabic: `INSTALL_AR.md`) in the package:

```
docker load -i geoassets-app-image.tar.gz
docker compose up -d --no-build --wait
docker compose exec app npm run admin:create
```

Then open `http://localhost:8080`.
