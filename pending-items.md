# Pending items

## Integrations

### Garmin
- [ ] Apply for Garmin Developer API access (Activity + Wellness)
- [ ] Register OAuth app and add `GARMIN_*` env vars on the server
- [ ] Set production callback: `https://<your-domain>/api/integrations/garmin/callback`
- [ ] Test per-user OAuth connect, token encryption, and historical sync
- [ ] Replace demo connect once credentials are live

### Strava
- [ ] Create app at [strava.com/settings/api](https://www.strava.com/settings/api)
- [ ] Add `STRAVA_*` env vars on the server
- [ ] Set callback domain and redirect: `https://<your-domain>/api/integrations/strava/callback`
- [ ] Test per-user OAuth connect and activity import
- [ ] Replace demo connect once credentials are live
