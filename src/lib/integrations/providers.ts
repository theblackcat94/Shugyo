import { NormalizedActivity, ActivityProvider, ActivityProviderId } from "./types";

function required(name: string) {
  return process.env[name] ?? "";
}

function toDate(value: unknown) {
  if (!value) {
    return undefined;
  }

  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function secondsBetween(start?: Date, end?: Date) {
  if (!start || !end) {
    return undefined;
  }

  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
}

function normaliseSport(value: unknown) {
  const sport = String(value ?? "training").trim();
  return sport || "training";
}

function createOAuth2Provider(config: {
  id: ActivityProviderId;
  label: string;
  priority: number;
  clientIdEnv: string;
  clientSecretEnv: string;
  authUrlEnv: string;
  tokenUrlEnv: string;
  revokeUrlEnv?: string;
  activitiesUrlEnv: string;
  activityUrlEnv?: string;
  scopes: string[];
  normalise: (payload: unknown) => NormalizedActivity;
}): ActivityProvider {
  return {
    id: config.id,
    label: config.label,
    priority: config.priority,
    scopes: config.scopes,
    configured() {
      return Boolean(required(config.clientIdEnv) && required(config.clientSecretEnv) && required(config.authUrlEnv) && required(config.tokenUrlEnv));
    },
    authorizationUrl(state, redirectUri) {
      const url = new URL(required(config.authUrlEnv));
      url.searchParams.set("client_id", required(config.clientIdEnv));
      url.searchParams.set("redirect_uri", redirectUri);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("scope", config.scopes.join(" "));
      url.searchParams.set("state", state);
      return url.toString();
    },
    async exchangeCode(code, redirectUri) {
      const response = await fetch(required(config.tokenUrlEnv), {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: required(config.clientIdEnv),
          client_secret: required(config.clientSecretEnv),
          code,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }),
      });

      if (!response.ok) {
        throw new Error(`${config.label} token exchange failed.`);
      }

      const payload = await response.json();
      const expiresIn = toNumber(payload.expires_in);
      return {
        accessToken: String(payload.access_token),
        refreshToken: payload.refresh_token ? String(payload.refresh_token) : undefined,
        expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000) : toDate(payload.expires_at ? Number(payload.expires_at) * 1000 : undefined),
        scopes: typeof payload.scope === "string" ? payload.scope.split(/[,\s]+/).filter(Boolean) : config.scopes,
        providerUserId: payload.athlete?.id ? String(payload.athlete.id) : payload.user?.id ? String(payload.user.id) : undefined,
      };
    },
    async refreshToken(refreshToken) {
      const response = await fetch(required(config.tokenUrlEnv), {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: required(config.clientIdEnv),
          client_secret: required(config.clientSecretEnv),
          refresh_token: refreshToken,
          grant_type: "refresh_token",
        }),
      });

      if (!response.ok) {
        throw new Error(`${config.label} token refresh failed.`);
      }

      const payload = await response.json();
      const expiresIn = toNumber(payload.expires_in);
      return {
        accessToken: String(payload.access_token),
        refreshToken: payload.refresh_token ? String(payload.refresh_token) : refreshToken,
        expiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000) : toDate(payload.expires_at ? Number(payload.expires_at) * 1000 : undefined),
        scopes: typeof payload.scope === "string" ? payload.scope.split(/[,\s]+/).filter(Boolean) : config.scopes,
      };
    },
    async fetchActivities(accessToken, since) {
      const url = new URL(required(config.activitiesUrlEnv));
      if (since) {
        url.searchParams.set(config.id === "strava" ? "after" : "start", config.id === "strava" ? String(Math.floor(since.getTime() / 1000)) : since.toISOString());
      }

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        throw new Error(`${config.label} activity fetch failed.`);
      }

      const payload = await response.json();
      const rows = Array.isArray(payload) ? payload : Array.isArray(payload.activities) ? payload.activities : [];
      return rows.map(config.normalise);
    },
    async fetchActivity(accessToken, id) {
      const template = required(config.activityUrlEnv ?? "");
      if (!template) {
        return null;
      }

      const response = await fetch(template.replace(":id", encodeURIComponent(id)), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        return null;
      }

      return config.normalise(await response.json());
    },
    async processWebhook(payload) {
      const objectId = (payload as { object_id?: unknown; activityId?: unknown })?.object_id ?? (payload as { object_id?: unknown; activityId?: unknown })?.activityId;
      return objectId ? [String(objectId)] : [];
    },
    normalise: config.normalise,
    async disconnect(accessToken) {
      const revokeUrl = config.revokeUrlEnv ? required(config.revokeUrlEnv) : "";
      if (!revokeUrl) {
        return;
      }

      await fetch(revokeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: accessToken }),
      }).catch(() => undefined);
    },
  };
}

export const providers = {
  strava: createOAuth2Provider({
    id: "strava",
    label: "Strava",
    priority: 50,
    clientIdEnv: "STRAVA_CLIENT_ID",
    clientSecretEnv: "STRAVA_CLIENT_SECRET",
    authUrlEnv: "STRAVA_AUTHORIZATION_URL",
    tokenUrlEnv: "STRAVA_TOKEN_URL",
    revokeUrlEnv: "STRAVA_REVOKE_URL",
    activitiesUrlEnv: "STRAVA_ACTIVITIES_URL",
    activityUrlEnv: "STRAVA_ACTIVITY_URL",
    scopes: ["read", "activity:read_all"],
    normalise(payload) {
      const row = payload as Record<string, unknown>;
      const startTime = toDate(row.start_date) ?? toDate(row.start_date_local) ?? new Date();
      const elapsedSeconds = toNumber(row.elapsed_time);
      const movingSeconds = toNumber(row.moving_time);
      const endTime = elapsedSeconds ? new Date(startTime.getTime() + elapsedSeconds * 1000) : undefined;

      return {
        provider: "strava",
        providerActivityId: String(row.id ?? row.external_id ?? cryptoRandomId()),
        externalId: row.external_id ? String(row.external_id) : undefined,
        startTime,
        endTime,
        sport: normaliseSport(row.sport_type ?? row.type),
        distanceMeters: toNumber(row.distance),
        durationSeconds: movingSeconds ?? elapsedSeconds,
        movingSeconds,
        elapsedSeconds,
        elevationGainMeters: toNumber(row.total_elevation_gain),
        avgHr: toNumber(row.average_heartrate),
        maxHr: toNumber(row.max_heartrate),
        avgPower: toNumber(row.average_watts),
        avgCadence: toNumber(row.average_cadence),
        calories: toNumber(row.calories),
        gpsPolyline: typeof row.map === "object" && row.map ? String((row.map as { summary_polyline?: unknown }).summary_polyline ?? "") || undefined : undefined,
        raw: payload,
      };
    },
  }),
  garmin: createOAuth2Provider({
    id: "garmin",
    label: "Garmin",
    priority: 100,
    clientIdEnv: "GARMIN_CONSUMER_KEY",
    clientSecretEnv: "GARMIN_CONSUMER_SECRET",
    authUrlEnv: "GARMIN_AUTHORIZATION_URL",
    tokenUrlEnv: "GARMIN_TOKEN_URL",
    revokeUrlEnv: "GARMIN_REVOKE_URL",
    activitiesUrlEnv: "GARMIN_ACTIVITIES_URL",
    activityUrlEnv: "GARMIN_ACTIVITY_URL",
    scopes: ["activities", "wellness"],
    normalise(payload) {
      const row = payload as Record<string, unknown>;
      const startTime = toDate(row.startTimeInSeconds ? Number(row.startTimeInSeconds) * 1000 : row.start_time) ?? toDate(row.startTimeLocal) ?? new Date();
      const durationSeconds = toNumber(row.durationInSeconds ?? row.duration);
      const endTime = durationSeconds ? new Date(startTime.getTime() + durationSeconds * 1000) : toDate(row.end_time);

      return {
        provider: "garmin",
        providerActivityId: String(row.activityId ?? row.summaryId ?? row.id ?? cryptoRandomId()),
        externalId: row.summaryId ? String(row.summaryId) : undefined,
        startTime,
        endTime,
        sport: normaliseSport(row.activityType ?? row.sport),
        distanceMeters: toNumber(row.distanceInMeters ?? row.distance),
        durationSeconds,
        movingSeconds: toNumber(row.activeTimeInSeconds ?? row.moving_time) ?? secondsBetween(startTime, endTime),
        elapsedSeconds: durationSeconds,
        elevationGainMeters: toNumber(row.elevationGainInMeters ?? row.elevation_gain),
        avgHr: toNumber(row.averageHeartRateInBeatsPerMinute ?? row.avg_hr),
        maxHr: toNumber(row.maxHeartRateInBeatsPerMinute ?? row.max_hr),
        avgPower: toNumber(row.averagePowerInWatts ?? row.avg_power),
        avgCadence: toNumber(row.averageRunCadenceInStepsPerMinute ?? row.averageBikeCadenceInRoundsPerMinute ?? row.avg_cadence),
        calories: toNumber(row.activeKilocalories ?? row.calories),
        trainingLoad: toNumber(row.trainingLoad ?? row.training_load),
        gpsPolyline: row.summaryPolyline ? String(row.summaryPolyline) : undefined,
        raw: payload,
      };
    },
  }),
} satisfies Record<ActivityProviderId, ActivityProvider>;

function cryptoRandomId() {
  return Math.random().toString(36).slice(2);
}

export function getProvider(id: ActivityProviderId) {
  return providers[id];
}
