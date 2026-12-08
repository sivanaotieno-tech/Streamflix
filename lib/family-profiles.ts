export type FamilyProfile = { id: string; name: string; kids: boolean };
export type FamilyProfileContent = {
  type?: string;
  media_type?: string;
  ageRating?: string | null;
  age_rating?: string | null;
  contentRating?: string | null;
  content_rating?: string | null;
  certification?: string | null;
  rated?: string | null;
  mpaa?: string | null;
};

export const DEFAULT_PROFILE: FamilyProfile = { id: "adult", name: "Adult", kids: false };
export const FAMILY_PROFILES_KEY = "streamivio:family-profiles";
export const ACTIVE_PROFILE_KEY = "streamivio:active-profile";
export const PARENT_PIN_HASH_KEY = "streamivio:parent-pin-hash";
export const continueWatchingKeyFor = (profileId: string) => "streamivio:continue-watching:" + profileId;

export const progressKeyFor = (id: string, profileId?: string) => {
  const activeId = profileId ?? (typeof window === "undefined" ? "adult" : window.localStorage.getItem(ACTIVE_PROFILE_KEY) || "adult");
  return "streamivio:playback-progress:" + (activeId === "adult" ? "" : activeId + ":") + id.toLowerCase();
};

export const isKidsSafe = (item: FamilyProfileContent | null | undefined) => {
  if (!item) return false;
  if (String(item.type || item.media_type || "").toLowerCase() === "kids") return true;
  const rating = String(item.ageRating || item.age_rating || item.contentRating || item.content_rating || item.certification || item.rated || item.mpaa || "")
    .trim()
    .toUpperCase()
    .replace(/^RATED\\s+/, "")
    .replace(/^US\\s*:\\s*/, "")
    .replace(/\\s+/g, "")
    .replace(/-(?:D|L|S|V|FV)$/, "");
  return ["G", "PG", "TV-Y", "TV-Y7", "TV-G", "TV-PG"].includes(rating);
};

export const hashParentPin = async (pin: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};
