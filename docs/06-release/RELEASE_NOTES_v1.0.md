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

- B-26 (Medium): the date fields in the filters use the browser's own date format instead of DD/MM/YYYY.
- B-27 (Low): the Arabic result count does not follow plural rules ("4 أصل").
- Tested on desktop Edge, Chrome and Firefox. Safari and real phones are not tested yet.
- The map needs internet access for OpenStreetMap tiles, unless another tile source is set in `.env`.
- With the phone (HTTPS) setting, sign-in works only at the address in `APP_ORIGIN`.

## How to run

See [Run it](../../README.md#run-it-t-27-adr-012) in the README:

```
docker compose up --build -d
docker compose exec app npm run admin:create
```

Then open `http://localhost:8080`.
