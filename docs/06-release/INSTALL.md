# GeoAssets v1.0: install and run

This package holds the application ready to run. You do not need the source code, Git or Node.js.

## You need
- A computer with a 64-bit Intel or AMD processor, and Docker Desktop (Windows, macOS) or Docker Engine with Compose v2 (Linux).
- Internet the first time, to download the database image, and later for the map background.
- Port 8080 free. For phones, port 8443 too.

On another processor type (for example Apple M chips), build from the [source](https://github.com/MahmodHelal/geoassets) as its README says.

## Install
Open a terminal (PowerShell on Windows) in the unpacked folder:

1. Load the application image:
   `docker load -i geoassets-app-image.tar.gz`
2. Start the system:
   `docker compose up -d --no-build --wait`
3. Create the first Administrator. It asks for a username, a full name and a password of 12 to 128 characters; the password is not shown:
   `docker compose exec app npm run admin:create`
4. Open `http://localhost:8080` and sign in. Create the categories first, then the assets.

Optional sample data, only while there are no categories or assets yet:
`docker compose exec app npm run seed:synthetic -- --assets 1000`

## Settings
Every setting has a default. To change one, copy `.env.example` to `.env`, edit it, and run step 2 again. The map source (`MAP_TILE_*`) is fixed when the image is built, so changing it needs a build from the source.

## Phones on the same network
1. In `.env` set `LAN_HOST` to this computer's network address (from `ipconfig`), for example `192.168.1.20`, and `APP_ORIGIN` to `https://192.168.1.20:8443`.
2. Run `docker compose --profile https up -d --no-build --wait`. If the firewall asks, allow port 8443 on the private network.
3. Copy the local certificate out: `docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./geoassets-local-root.crt`
4. Send that file to the phone and trust it:
   - **Android:** Settings → Security → Encryption & credentials → Install a certificate → CA certificate.
   - **iPhone:** open the file and install the profile, then Settings → General → About → Certificate Trust Settings, and turn on full trust.
5. Open the `APP_ORIGIN` address on the phone. From now on use this address on the computer too.
6. Remove the certificate from the phone when you stop using the system.

## Daily use
| To | Run |
|---|---|
| Stop, keeping the data | `docker compose down` (with phones: `docker compose --profile https down`) |
| Start again | step 2 |
| See if it is healthy | `docker compose ps` |
| See the log | `docker compose logs app` |
| Back up | `.\scripts\backup.ps1` (Windows) or `scripts/backup.sh` |
| Restore into an empty system | `.\scripts\restore.ps1 -Backup backups\<date-time> -Yes` or `scripts/restore.sh backups/<date-time> --yes` |

If PowerShell refuses to run a script, use `powershell -ExecutionPolicy Bypass -File scripts\backup.ps1`.

`docker compose down -v` **deletes all data**. Use it only to start from zero.

## Limits
- For use on one computer and its local network. The database password in `docker-compose.yml` is a known local one; before any wider deployment it must be replaced (DEC-96).
- The other known limits are in `RELEASE_NOTES.md`.
