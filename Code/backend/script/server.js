const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const PORT = process.env.PORT || 5000;
const AUTH_KEY = (process.env.TMDB_AUTH_KEY || "").trim();
const TMDB_BASE_URL = "https://api.themoviedb.org/3";

app.use(cors());
app.use(express.json());

// Serve the frontend static files so visiting http://localhost:5000 works directly
app.use(express.static(path.resolve(__dirname, "../../frontend")));

/**
 * Shared helper for calling the TMDB v3 REST API with Bearer authentication.
 */
async function tmdbFetch(endpoint, queryParams = {}) {
  if (!AUTH_KEY) {
    const err = new Error("TMDB_AUTH_KEY is missing in backend/.env");
    err.status = 500;
    throw err;
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set("language", "en-US");

  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${AUTH_KEY}`,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    let message = `TMDB API request failed (${response.status})`;
    try {
      const errorBody = await response.json();
      if (errorBody && errorBody.status_message) {
        message = errorBody.status_message;
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

/**
 * Wraps route handlers so TMDB errors return consistent JSON responses.
 */
function handleTmdbRoute(buildRequest) {
  return async (req, res) => {
    try {
      const data = await buildRequest(req);
      res.json(data);
    } catch (error) {
      const status = error.status || 500;
      res.status(status).json({
        error: error.message || "Failed to fetch data from TMDB"
      });
    }
  };
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(AUTH_KEY)
  });
});

// Genres list
app.get(
  "/api/movies/genres",
  handleTmdbRoute(() => tmdbFetch("/genre/movie/list"))
);

// Trending movies (weekly)
app.get(
  "/api/movies/trending",
  handleTmdbRoute((req) =>
    tmdbFetch("/trending/movie/week", { page: req.query.page || 1 })
  )
);

// Now playing movies
app.get(
  "/api/movies/now-playing",
  handleTmdbRoute((req) =>
    tmdbFetch("/movie/now_playing", { page: req.query.page || 1 })
  )
);

// Popular movies (supports both /api/movies/popular and legacy /movies/popular)
const popularHandler = handleTmdbRoute((req) =>
  tmdbFetch("/movie/popular", { page: req.query.page || 1 })
);
app.get("/api/movies/popular", popularHandler);
app.get("/movies/popular", popularHandler);

// Top rated movies (supports both /api/movies/top and legacy /movies/top)
const topRatedHandler = handleTmdbRoute((req) =>
  tmdbFetch("/movie/top_rated", { page: req.query.page || 1 })
);
app.get("/api/movies/top", topRatedHandler);
app.get("/movies/top", topRatedHandler);

// Search movies by title
app.get("/api/movies/search", async (req, res) => {
  const query = (req.query.query || "").trim();
  if (!query) {
    return res.status(400).json({ error: "Search query is required" });
  }

  try {
    const data = await tmdbFetch("/search/movie", {
      query,
      page: req.query.page || 1,
      include_adult: false
    });
    res.json(data);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Failed to search movies"
    });
  }
});

// Discover movies by genre and sort order
app.get(
  "/api/movies/discover",
  handleTmdbRoute((req) => {
    const sortBy = req.query.sort_by || "popularity.desc";
    const params = {
      page: req.query.page || 1,
      sort_by: sortBy,
      with_genres: req.query.genre || "",
      include_adult: false
    };

    // Prevent obscure 1-vote titles from dominating "Highest Rated"
    if (sortBy === "vote_average.desc") {
      params["vote_count.gte"] = 200;
    }

    return tmdbFetch("/discover/movie", params);
  })
);

// Full movie details (including cast, director, trailers, and similar movies)
app.get("/api/movies/:id", async (req, res) => {
  const movieId = Number(req.params.id);
  if (!Number.isInteger(movieId) || movieId <= 0) {
    return res.status(400).json({ error: "Invalid movie ID" });
  }

  try {
    const data = await tmdbFetch(`/movie/${movieId}`, {
      append_to_response: "credits,videos,similar"
    });
    res.json(data);
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Failed to fetch movie details"
    });
  }
});

app.listen(PORT, () => {
  console.log(`CineVerse server running on http://localhost:${PORT}`);
});
