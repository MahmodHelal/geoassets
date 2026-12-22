# GeoAssets v1.0 — DRAFT, not released

Prepared 2026-12-22 from commit `3816cdc`. The date, final commit and test case IDs (`TC-xx`) are filled in at release. Status: [NOT READY](READINESS_v1.0.md).

## Features delivered

- F-01 Sign in and sign out (T-05, T-16)
- F-02 Manage user accounts (T-07, T-23)
- F-03 Manage categories (T-08, T-22)
- F-04 Register an asset (T-09, T-11, T-19)
- F-05 Nearby-asset warning (T-10, T-11, T-13, T-19)
- F-06 Edit an asset (T-13, T-19)
- F-07 Delete an asset (T-13, T-18)
- F-08 Asset map (T-12, T-17)
- F-09 Asset list (T-12, T-17)
- F-10 Search and filters (T-12, T-17)
- F-11 Asset details (T-12, T-18)
- F-12 Dashboard (T-14, T-21)
- F-13 Language and direction (T-15)
- F-14 Use the device location (Could) (T-20)
- F-15 Take the photo with the camera (Could) (T-20)

## Not in this release

- Search relevance ranking (F-5 of the peer review): out of scope unless the BO approves it (DEC-94).
- Every feature in the approved Business Analysis is included.

## Known issues and limits

- Tested on Microsoft Edge and Chromium only. Firefox, Safari and real phones are not tested yet.
- The map needs internet access for OpenStreetMap tiles, unless another tile source is set in `.env`.
- With the phone (HTTPS) setting, sign-in works only at the address in `APP_ORIGIN`.

## How to run

See [Run it](../../README.md#run-it-t-27-adr-012) in the README:

```
docker compose up --build -d
docker compose exec app npm run admin:create
```

Then open `http://localhost:8080`.
