const API_BASE_URL =
  window.location.port === "5000" && window.location.protocol.startsWith("http")
    ? "/api/movies"
    : "http://localhost:5000/api/movies";

const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

const POSTER_FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #7c2d12, #1c1917)",
  "linear-gradient(135deg, #0f172a, #1d4ed8)",
  "linear-gradient(135deg, #1e293b, #0369a1)",
  "linear-gradient(135deg, #7f1d1d, #18181b)",
  "linear-gradient(135deg, #b45309, #292524)",
  "linear-gradient(135deg, #065f46, #111827)"
];

export function getPosterUrl(posterPath, size = "w500") {
  return posterPath ? `${TMDB_IMAGE_BASE}/${size}${posterPath}` : "";
}

export function getBackdropUrl(backdropPath, size = "original") {
  return backdropPath ? `${TMDB_IMAGE_BASE}/${size}${backdropPath}` : "";
}

export function getProfileUrl(profilePath, size = "w185") {
  return profilePath ? `${TMDB_IMAGE_BASE}/${size}${profilePath}` : "";
}

export function getFallbackGradient(id = 0) {
  const index = Math.abs(Number(id) || 0) % POSTER_FALLBACK_GRADIENTS.length;
  return POSTER_FALLBACK_GRADIENTS[index];
}

export function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";
}

export function formatRuntime(minutes) {
  if (!minutes || minutes <= 0) return "N/A";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

/**
 * Shared fetch wrapper for talking to the CineVerse Express backend.
 */
async function apiRequest(endpoint, params = {}) {
  const url = new URL(`${API_BASE_URL}${endpoint}`, window.location.origin);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(url.toString(), { signal: controller.signal });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Request timed out while contacting the CineVerse API.");
    }
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot connect to the CineVerse backend (http://localhost:5000). Make sure the backend server is running."
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function normalizeMovieSummary(movie, genreMap = {}) {
  const genreIds = Array.isArray(movie.genre_ids)
    ? movie.genre_ids
    : Array.isArray(movie.genres)
      ? movie.genres.map((g) => g.id)
      : [];

  const genreNames = Array.isArray(movie.genres) && movie.genres.length > 0
    ? movie.genres.map((g) => g.name)
    : genreIds.map((id) => genreMap[id]).filter(Boolean);

  return {
    id: movie.id,
    title: movie.title || movie.original_title || "Untitled",
    year: movie.release_date ? movie.release_date.slice(0, 4) : "TBA",
    releaseDate: movie.release_date || "",
    rating: Number(movie.vote_average || 0),
    voteCount: Number(movie.vote_count || 0),
    popularity: Number(movie.popularity || 0),
    plot: movie.overview || "No overview available for this title yet.",
    posterPath: movie.poster_path || "",
    backdropPath: movie.backdrop_path || "",
    posterUrl: getPosterUrl(movie.poster_path, "w500"),
    backdropUrl: getBackdropUrl(movie.backdrop_path, "original"),
    fallbackBg: getFallbackGradient(movie.id),
    genreIds,
    genreNames: genreNames.length > 0 ? genreNames : ["Movie"],
    language: (movie.original_language || "en").toUpperCase()
  };
}

export function normalizeMovieDetails(raw, genreMap = {}) {
  const base = normalizeMovieSummary(raw, genreMap);

  const crew = raw.credits?.crew || [];
  const directors = crew
    .filter((person) => person.job === "Director")
    .map((person) => person.name);

  const cast = (raw.credits?.cast || []).slice(0, 8).map((actor) => ({
    id: actor.id,
    name: actor.name,
    role: actor.character || "Cast",
    profileUrl: getProfileUrl(actor.profile_path, "w185"),
    initials: getInitials(actor.name)
  }));

  const videos = raw.videos?.results || [];
  const trailer =
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ||
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
    videos.find((v) => v.site === "YouTube" && v.type === "Teaser") ||
    videos.find((v) => v.site === "YouTube") ||
    null;

  const similar = (raw.similar?.results || [])
    .slice(0, 5)
    .map((item) => normalizeMovieSummary(item, genreMap));

  return {
    ...base,
    tagline: raw.tagline || "",
    runtime: formatRuntime(raw.runtime),
    director: directors.length > 0 ? directors.join(", ") : "Unknown",
    cast,
    trailerKey: trailer ? trailer.key : "",
    trailerName: trailer ? trailer.name : "",
    similar
  };
}

export async function getGenres() {
  const data = await apiRequest("/genres");
  return data.genres || [];
}

export async function getTrendingMovies(page = 1) {
  return apiRequest("/trending", { page });
}

export async function getPopularMovies(page = 1) {
  return apiRequest("/popular", { page });
}

export async function getTopRatedMovies(page = 1) {
  return apiRequest("/top", { page });
}

export async function getNowPlayingMovies(page = 1) {
  return apiRequest("/now-playing", { page });
}

export async function searchMovies(query, page = 1) {
  return apiRequest("/search", { query, page });
}

export async function discoverMovies({ genreId = "", sortBy = "popularity.desc", page = 1 } = {}) {
  return apiRequest("/discover", {
    genre: genreId,
    sort_by: sortBy,
    page
  });
}

export async function getMovieDetails(movieId) {
  return apiRequest(`/${movieId}`);
}
