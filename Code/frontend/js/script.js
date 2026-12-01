import * as MovieAPI from "./api.js";

/* =========================================================================
   1. APPLICATION STATE
========================================================================= */
const STORAGE_KEYS = {
  watchlist: "cineverse_watchlist_v1",
  user: "cineverse_user_v1"
};

const PREFERRED_GENRES = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Drama",
  "Horror",
  "Mystery",
  "Romance",
  "Science Fiction",
  "Thriller"
];

const state = {
  currentView: 1, // 1: Home, 2: Browse/Search Grid, 3: Movie Detail, 4: Empty/Error/Mobile
  previousView: 1,

  // TMDB Data
  genres: [],
  genreMap: {},
  trendingMovies: [],
  popularMovies: [],
  gridMovies: [],
  gridPage: 1,
  gridTotalPages: 1,
  gridTotalResults: 0,
  gridMode: "popular", // "popular" | "top" | "discover" | "search" | "watchlist"

  // Filters & Search
  searchText: "",
  selectedGenreId: "", // "" means All
  sortBy: "popularity.desc",

  // Hero Carousel
  heroIndex: 0,

  // Detail View
  selectedMovieId: null,
  selectedMovieDetail: null,
  detailsCache: new Map(),

  // UI Status
  isInitializing: true,
  isGridLoading: false,
  isDetailLoading: false,
  isRetrying: false,
  apiError: "",
  gridError: "",
  detailError: "",

  // View 4 (Showcase / Edge Cases)
  view4Mode: "all", // "all" | "empty" | "error"
  mobileEmptyMode: false,

  // User & Watchlist
  watchlist: loadWatchlist(),
  user: loadUser()
};

let heroTimer = null;
let searchDebounceTimer = null;
let toastTimer = null;

/* =========================================================================
   2. UTILITIES & LOCAL STORAGE
========================================================================= */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function loadWatchlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.watchlist);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWatchlist() {
  try {
    localStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(state.watchlist));
  } catch {
    // Ignore storage quota issues
  }
}

function loadUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveUser(user) {
  state.user = user;
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.user);
    }
  } catch {
    // Ignore storage quota issues
  }
}

function isInWatchlist(movieId) {
  return state.watchlist.some((item) => item.id === Number(movieId));
}

function findKnownMovie(movieId) {
  const id = Number(movieId);
  return (
    state.trendingMovies.find((m) => m.id === id) ||
    state.popularMovies.find((m) => m.id === id) ||
    state.gridMovies.find((m) => m.id === id) ||
    state.watchlist.find((m) => m.id === id) ||
    (state.selectedMovieDetail && state.selectedMovieDetail.id === id
      ? state.selectedMovieDetail
      : null)
  );
}

function toggleWatchlist(movieId) {
  const id = Number(movieId);
  const existingIndex = state.watchlist.findIndex((m) => m.id === id);

  if (existingIndex >= 0) {
    const removed = state.watchlist[existingIndex];
    state.watchlist.splice(existingIndex, 1);
    saveWatchlist();
    showToast(`Removed "${removed.title}" from Watchlist`);
  } else {
    const movie = findKnownMovie(id);
    if (!movie) return;
    state.watchlist.unshift({
      id: movie.id,
      title: movie.title,
      year: movie.year,
      rating: movie.rating,
      voteCount: movie.voteCount,
      popularity: movie.popularity,
      plot: movie.plot,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      fallbackBg: movie.fallbackBg,
      genreNames: movie.genreNames,
      genreIds: movie.genreIds,
      language: movie.language
    });
    saveWatchlist();
    showToast(`Added "${movie.title}" to Watchlist`);
  }

  if (state.currentView === 2 && state.gridMode === "watchlist") {
    state.gridMovies = [...state.watchlist];
    state.gridTotalResults = state.watchlist.length;
  }

  updateNavbarUI();
  renderCurrentView();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 2800);
}

/* =========================================================================
   3. DATA FETCHING FROM BACKEND TMDB API
========================================================================= */
async function initializeApp() {
  state.isInitializing = true;
  state.apiError = "";
  renderCurrentView();

  try {
    const [genresList, trendingData, popularData] = await Promise.all([
      MovieAPI.getGenres(),
      MovieAPI.getTrendingMovies(1),
      MovieAPI.getPopularMovies(1)
    ]);

    const genreMap = {};
    for (const g of genresList) {
      genreMap[g.id] = g.name;
    }

    const filteredGenres = genresList.filter((g) => PREFERRED_GENRES.includes(g.name));
    state.genres = filteredGenres.length > 0 ? filteredGenres : genresList.slice(0, 10);
    state.genreMap = genreMap;

    state.trendingMovies = (trendingData.results || []).map((m) =>
      MovieAPI.normalizeMovieSummary(m, genreMap)
    );
    state.popularMovies = (popularData.results || []).map((m) =>
      MovieAPI.normalizeMovieSummary(m, genreMap)
    );

    state.gridMovies = [...state.popularMovies];
    state.gridPage = popularData.page || 1;
    state.gridTotalPages = Math.min(popularData.total_pages || 1, 500);
    state.gridTotalResults = popularData.total_results || state.popularMovies.length;
    state.gridMode = "popular";

    if (state.trendingMovies.length > 0) {
      state.selectedMovieId = state.trendingMovies[0].id;
    }

    startHeroRotation();
  } catch (error) {
    state.apiError = error.message || "Unable to load movies from TMDB.";
  } finally {
    state.isInitializing = false;
    renderCurrentView();
  }
}

async function loadGridMovies(page = 1) {
  if (state.gridMode === "watchlist") {
    state.gridMovies = filterAndSortLocalMovies(state.watchlist);
    state.gridPage = 1;
    state.gridTotalPages = 1;
    state.gridTotalResults = state.gridMovies.length;
    state.isGridLoading = false;
    state.gridError = "";
    renderGridRegionOrView();
    return;
  }

  state.isGridLoading = true;
  state.gridError = "";
  renderGridRegionOrView();

  try {
    let data;
    const query = state.searchText.trim();

    if (query) {
      state.gridMode = "search";
      data = await MovieAPI.searchMovies(query, page);
    } else if (state.gridMode === "top" && !state.selectedGenreId) {
      data = await MovieAPI.getTopRatedMovies(page);
    } else if (state.selectedGenreId || state.sortBy !== "popularity.desc") {
      state.gridMode = "discover";
      data = await MovieAPI.discoverMovies({
        genreId: state.selectedGenreId,
        sortBy: state.sortBy,
        page
      });
    } else {
      state.gridMode = "popular";
      data = await MovieAPI.getPopularMovies(page);
    }

    let normalized = (data.results || []).map((m) =>
      MovieAPI.normalizeMovieSummary(m, state.genreMap)
    );

    if (state.gridMode === "search") {
      normalized = filterAndSortLocalMovies(normalized);
    }

    state.gridMovies = normalized;
    state.gridPage = data.page || page;
    state.gridTotalPages = Math.min(data.total_pages || 1, 500);
    state.gridTotalResults = data.total_results ?? normalized.length;
  } catch (error) {
    state.gridError = error.message || "Failed to load movies.";
    state.gridMovies = [];
  } finally {
    state.isGridLoading = false;
    renderGridRegionOrView();
  }
}

function filterAndSortLocalMovies(list) {
  let result = [...list];

  if (state.selectedGenreId) {
    const gid = Number(state.selectedGenreId);
    result = result.filter((m) => m.genreIds.includes(gid));
  }

  if (state.searchText.trim() && state.gridMode === "watchlist") {
    const q = state.searchText.trim().toLowerCase();
    result = result.filter((m) => m.title.toLowerCase().includes(q));
  }

  if (state.sortBy === "vote_average.desc") {
    result.sort((a, b) => b.rating - a.rating);
  } else if (state.sortBy === "primary_release_date.desc") {
    result.sort((a, b) => (b.releaseDate || "").localeCompare(a.releaseDate || ""));
  } else {
    result.sort((a, b) => b.popularity - a.popularity);
  }

  return result;
}

async function openMovieDetail(movieId) {
  const id = Number(movieId);
  if (!id) return;

  if (state.currentView !== 3) {
    state.previousView = state.currentView === 4 ? 2 : state.currentView;
  }

  state.selectedMovieId = id;
  state.currentView = 3;
  state.detailError = "";
  updateNavbarUI();
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (state.detailsCache.has(id)) {
    state.selectedMovieDetail = state.detailsCache.get(id);
    state.isDetailLoading = false;
    renderCurrentView();
    return;
  }

  state.selectedMovieDetail = null;
  state.isDetailLoading = true;
  renderCurrentView();

  try {
    const raw = await MovieAPI.getMovieDetails(id);
    const detail = MovieAPI.normalizeMovieDetails(raw, state.genreMap);
    state.detailsCache.set(id, detail);
    state.selectedMovieDetail = detail;
  } catch (error) {
    state.detailError = error.message || "Unable to fetch movie details from TMDB.";
  } finally {
    state.isDetailLoading = false;
    renderCurrentView();
  }
}

function startHeroRotation() {
  clearInterval(heroTimer);
  heroTimer = setInterval(() => {
    const heroCount = Math.min(state.trendingMovies.length, 5);
    if (state.currentView === 1 && heroCount > 1) {
      state.heroIndex = (state.heroIndex + 1) % heroCount;
      renderCurrentView();
    }
  }, 7000);
}

/* =========================================================================
   4. SHARED CARD & COMPONENT TEMPLATES
========================================================================= */
function renderPosterImage(movie, altTitle) {
  const safeTitle = escapeHtml(altTitle || movie.title);
  const safeSub = escapeHtml(movie.genreNames?.[0] || "Movie");

  if (!movie.posterUrl) {
    return `
      <div class="poster-fallback" style="background: ${movie.fallbackBg};">
        <div class="poster-art-title">${safeTitle}</div>
        <div class="poster-art-sub">${safeSub}</div>
      </div>
    `;
  }

  return `
    <img
      class="poster-img"
      src="${escapeHtml(movie.posterUrl)}"
      alt="${safeTitle} Poster"
      loading="lazy"
      onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
    />
    <div class="poster-fallback" style="display: none; background: ${movie.fallbackBg};">
      <div class="poster-art-title">${safeTitle}</div>
      <div class="poster-art-sub">${safeSub}</div>
    </div>
  `;
}

function createMovieCard(movie) {
  const saved = isInWatchlist(movie.id);
  const genreLabel = escapeHtml(movie.genreNames?.[0] || "Movie");
  const title = escapeHtml(movie.title);

  return `
    <article class="movie-card" data-action="open-detail" data-id="${movie.id}">
      <div class="poster-box">
        <button
          type="button"
          class="watchlist-chip-btn ${saved ? "saved" : ""}"
          data-action="toggle-watchlist"
          data-id="${movie.id}"
          title="${saved ? "Remove from Watchlist" : "Add to Watchlist"}"
          aria-label="${saved ? "Remove from Watchlist" : "Add to Watchlist"}"
        >
          ${saved ? "&#10003;" : "+"}
        </button>
        <span class="poster-badge">&#9733; ${movie.rating ? movie.rating.toFixed(1) : "NR"}</span>
        ${renderPosterImage(movie, movie.title)}
      </div>
      <div class="card-body">
        <div class="card-title" title="${title}">${title}</div>
        <div class="card-meta">
          <span class="genre-chip">${genreLabel}</span>
          <span>${escapeHtml(movie.year)}</span>
        </div>
      </div>
    </article>
  `;
}

function renderSkeletonGrid(count = 10) {
  return `
    <div class="movie-grid">
      ${Array.from({ length: count })
        .map(
          () => `
          <div class="skeleton-card">
            <div class="skeleton-poster"></div>
            <div class="skeleton-line"></div>
            <div class="skeleton-line short"></div>
          </div>
        `
        )
        .join("")}
    </div>
  `;
}

function renderGenrePills(actionName) {
  return `
    <div class="genre-pills">
      <button
        type="button"
        class="genre-btn ${state.selectedGenreId === "" ? "active" : ""}"
        data-action="${actionName}"
        data-genre=""
      >
        All
      </button>
      ${state.genres
        .map(
          (g) => `
          <button
            type="button"
            class="genre-btn ${String(state.selectedGenreId) === String(g.id) ? "active" : ""}"
            data-action="${actionName}"
            data-genre="${g.id}"
          >
            ${escapeHtml(g.name)}
          </button>
        `
        )
        .join("")}
    </div>
  `;
}

function renderErrorCard(message, retryAction = "retry-init") {
  return `
    <div class="state-card error-card">
      <div class="state-icon">&#9888;</div>
      <h3>Unable to load movies</h3>
      <p>${escapeHtml(message || "Please check your internet connection, backend server, or TMDB API key.")}</p>
      <button type="button" class="btn-primary" data-action="${retryAction}" ${state.isRetrying ? "disabled" : ""}>
        ${state.isRetrying ? '<span class="spinner"></span> Retrying...' : "Retry"}
      </button>
    </div>
  `;
}

/* =========================================================================
   5. VIEW 1: HOME & SEARCH INTERFACE
========================================================================= */
function renderHomeView() {
  if (state.isInitializing) {
    return `
      <section class="fade-in">
        <div class="hero-banner" style="min-height: 380px;">
          <div class="hero-content">
            <span class="hero-tag">Loading TMDB</span>
            <h1 class="hero-title">Fetching Live Movies...</h1>
            <p class="hero-plot">Connecting to the TMDB API for trending releases, genres, and cast metadata.</p>
          </div>
        </div>
        ${renderSkeletonGrid(5)}
      </section>
    `;
  }

  if (state.apiError && state.trendingMovies.length === 0) {
    return `
      <section class="fade-in">
        ${renderErrorCard(state.apiError, "retry-init")}
      </section>
    `;
  }

  const heroPool = state.trendingMovies.slice(0, 5);
  const hero = heroPool[state.heroIndex % heroPool.length] || state.popularMovies[0];
  const isSaved = hero ? isInWatchlist(hero.id) : false;

  return `
    <section class="fade-in">
      ${hero ? `
        <div class="hero-banner" style="${!hero.backdropUrl ? `background: ${hero.fallbackBg};` : ""}">
          ${hero.backdropUrl ? `<img class="hero-backdrop-img" src="${escapeHtml(hero.backdropUrl)}" alt="${escapeHtml(hero.title)} Backdrop" />` : ""}
          <div class="hero-overlay"></div>
          <div class="hero-content">
            <span class="hero-tag">Trending on TMDB</span>
            <h1 class="hero-title">${escapeHtml(hero.title)}</h1>
            <div class="hero-meta">
              <span class="rating-pill">&#9733; TMDB ${hero.rating ? hero.rating.toFixed(1) : "NR"}</span>
              <span class="meta-badge">${escapeHtml(hero.year)}</span>
              <span class="meta-badge">${escapeHtml(hero.language)}</span>
              <span class="meta-badge">${escapeHtml(hero.genreNames.slice(0, 2).join(" &bull; "))}</span>
            </div>
            <p class="hero-plot">${escapeHtml(hero.plot)}</p>
            <div class="hero-buttons">
              <button type="button" class="btn-primary" data-action="watch-trailer" data-id="${hero.id}">&#9658; Watch Trailer</button>
              <button type="button" class="btn-outline" data-action="toggle-watchlist" data-id="${hero.id}">
                ${isSaved ? "&#10003; In Watchlist" : "+ Watchlist"}
              </button>
              <button type="button" class="btn-outline" data-action="open-detail" data-id="${hero.id}">Details &rarr;</button>
            </div>
          </div>

          ${heroPool.length > 1 ? `
            <div class="hero-dots" aria-label="Featured Movie Slides">
              ${heroPool
                .map(
                  (_, idx) => `
                  <button
                    type="button"
                    class="hero-dot ${idx === state.heroIndex ? "active" : ""}"
                    data-action="select-hero"
                    data-index="${idx}"
                    aria-label="Show featured movie ${idx + 1}"
                  ></button>
                `
                )
                .join("")}
            </div>
          ` : ""}
        </div>
      ` : ""}

      <div class="search-box-card">
        <form class="search-form" id="home-search-form">
          <input
            type="text"
            id="home-search-input"
            class="search-input"
            value="${escapeHtml(state.searchText)}"
            placeholder="Search TMDB movies by title..."
          />
          <button type="submit" class="btn-primary">Search</button>
        </form>
        ${renderGenrePills("home-genre")}
      </div>

      <div class="section-header">
        <div>
          <h2 class="section-title">Trending This Week</h2>
          <p class="section-subtitle">Click any movie poster to inspect full TMDB cast, director, and trailer</p>
        </div>
        <button type="button" class="btn-outline" data-action="browse-popular">Browse All &rarr;</button>
      </div>

      <div class="movie-grid">
        ${state.trendingMovies.slice(0, 5).map(createMovieCard).join("")}
      </div>

      <div class="section-header">
        <div>
          <h2 class="section-title">Popular Releases</h2>
          <p class="section-subtitle">Live popular titles extracted from TMDB</p>
        </div>
        <button type="button" class="btn-outline" data-action="browse-top">Top Rated &rarr;</button>
      </div>

      <div class="movie-grid">
        ${state.popularMovies.slice(0, 5).map(createMovieCard).join("")}
      </div>
    </section>
  `;
}

/* =========================================================================
   6. VIEW 2: BROWSE & SEARCH RESULTS GRID
========================================================================= */
function getGridHeading() {
  if (state.gridMode === "watchlist") {
    return {
      title: "My Watchlist",
      subtitle: `${state.gridMovies.length} saved movie(s)`
    };
  }
  if (state.searchText.trim()) {
    return {
      title: `Search Results for "${state.searchText.trim()}"`,
      subtitle: `${state.gridTotalResults.toLocaleString()} match(es) on TMDB`
    };
  }
  if (state.gridMode === "top") {
    return {
      title: "Top Rated Movies",
      subtitle: `Page ${state.gridPage} of ${state.gridTotalPages}`
    };
  }
  if (state.selectedGenreId) {
    const genreName = state.genreMap[Number(state.selectedGenreId)] || "Selected Genre";
    return {
      title: `${genreName} Movies`,
      subtitle: `${state.gridTotalResults.toLocaleString()} titles found on TMDB`
    };
  }
  return {
    title: "Discover Popular Movies",
    subtitle: `Page ${state.gridPage} of ${state.gridTotalPages} • Powered by TMDB`
  };
}

function renderGridResultsInner() {
  if (state.isGridLoading) {
    return renderSkeletonGrid(10);
  }

  if (state.gridError) {
    return renderErrorCard(state.gridError, "retry-grid");
  }

  if (state.gridMovies.length === 0) {
    const emptyMsg =
      state.gridMode === "watchlist"
        ? "Your watchlist is empty. Click the + icon on any movie card to save it here."
        : `We couldn't find any TMDB movies matching "${state.searchText}". Try another title or reset filters.`;

    return `
      <div class="state-card">
        <div class="state-icon">&#128269;</div>
        <h3>${state.gridMode === "watchlist" ? "No Saved Movies Yet" : "No Movies Found"}</h3>
        <p>${escapeHtml(emptyMsg)}</p>
        <button type="button" class="btn-primary" data-action="clear-search">
          ${state.gridMode === "watchlist" ? "Explore Movies" : "Clear Search"}
        </button>
      </div>
    `;
  }

  return `
    <div class="movie-grid">
      ${state.gridMovies.map(createMovieCard).join("")}
    </div>

    ${state.gridMode !== "watchlist" && state.gridTotalPages > 1 ? `
      <div class="pagination-bar">
        <button
          type="button"
          class="btn-outline"
          data-action="change-page"
          data-page="${state.gridPage - 1}"
          ${state.gridPage <= 1 ? "disabled" : ""}
        >
          &larr; Previous
        </button>
        <span class="page-info">Page ${state.gridPage} of ${state.gridTotalPages}</span>
        <button
          type="button"
          class="btn-outline"
          data-action="change-page"
          data-page="${state.gridPage + 1}"
          ${state.gridPage >= state.gridTotalPages ? "disabled" : ""}
        >
          Next &rarr;
        </button>
      </div>
    ` : ""}
  `;
}

function renderGridView() {
  const heading = getGridHeading();

  return `
    <section class="fade-in">
      <div class="section-header">
        <div>
          <h1 class="section-title" id="grid-title">${escapeHtml(heading.title)}</h1>
          <p class="section-subtitle" id="grid-subtitle">${escapeHtml(heading.subtitle)}</p>
        </div>
      </div>

      <div class="search-box-card">
        <form class="search-form" id="grid-search-form">
          <input
            type="text"
            id="grid-search-input"
            class="search-input"
            value="${escapeHtml(state.searchText)}"
            placeholder="Search movies by title..."
          />
          <button type="submit" class="btn-primary">Search</button>
          ${state.searchText || state.selectedGenreId || state.gridMode === "watchlist"
            ? `<button type="button" class="btn-outline" data-action="clear-search">Reset</button>`
            : ""}
        </form>

        <div class="filter-row">
          ${renderGenrePills("grid-genre")}

          <div class="sort-wrap">
            <label for="sort-dropdown" class="sort-label">Sort by:</label>
            <select id="sort-dropdown" class="sort-select">
              <option value="popularity.desc" ${state.sortBy === "popularity.desc" ? "selected" : ""}>Most Popular</option>
              <option value="vote_average.desc" ${state.sortBy === "vote_average.desc" ? "selected" : ""}>TMDB Rating (High to Low)</option>
              <option value="primary_release_date.desc" ${state.sortBy === "primary_release_date.desc" ? "selected" : ""}>Release Year (Newest)</option>
            </select>
          </div>
        </div>
      </div>

      <div id="grid-results-region">
        ${renderGridResultsInner()}
      </div>
    </section>
  `;
}

function renderGridRegionOrView() {
  if (state.currentView !== 2) {
    renderCurrentView();
    return;
  }

  const region = document.getElementById("grid-results-region");
  const titleEl = document.getElementById("grid-title");
  const subEl = document.getElementById("grid-subtitle");

  if (region && titleEl && subEl) {
    const heading = getGridHeading();
    titleEl.textContent = heading.title;
    subEl.textContent = heading.subtitle;
    region.innerHTML = renderGridResultsInner();
  } else {
    renderCurrentView();
  }
}

/* =========================================================================
   7. VIEW 3: MOVIE DETAIL VIEW (TMDB CREDITS, TRAILERS & SIMILAR)
========================================================================= */
function renderDetailView() {
  if (state.isDetailLoading) {
    return `
      <section class="fade-in">
        <button type="button" class="back-btn" data-action="go-back">&larr; Back</button>
        <div class="detail-layout">
          <div class="skeleton-poster" style="border-radius: 12px;"></div>
          <div>
            <div class="skeleton-line" style="height: 32px; width: 65%; margin-left: 0;"></div>
            <div class="skeleton-line" style="width: 40%; margin-left: 0;"></div>
            <div class="skeleton-line" style="height: 80px; width: 100%; margin-left: 0; margin-top: 24px;"></div>
          </div>
        </div>
      </section>
    `;
  }

  if (state.detailError) {
    return `
      <section class="fade-in">
        <button type="button" class="back-btn" data-action="go-back">&larr; Back</button>
        ${renderErrorCard(state.detailError, "retry-detail")}
      </section>
    `;
  }

  const m = state.selectedMovieDetail;
  if (!m) {
    const fallbackMovie = state.trendingMovies[0] || state.popularMovies[0];
    if (fallbackMovie) {
      openMovieDetail(fallbackMovie.id);
      return `<section class="fade-in"><p>Loading movie details...</p></section>`;
    }
    return renderErrorCard("Select a movie to inspect its TMDB details.", "retry-init");
  }

  const saved = isInWatchlist(m.id);
  const ratingPercent = Math.round((m.rating / 10) * 100);

  return `
    <section class="fade-in">
      <button type="button" class="back-btn" data-action="go-back">&larr; Back to Results</button>

      <div class="detail-layout">
        <div>
          <div class="detail-poster-wrap">
            <span class="poster-badge">&#9733; ${m.rating ? m.rating.toFixed(1) : "NR"}</span>
            ${renderPosterImage(m, m.title)}
          </div>
        </div>

        <div class="detail-info">
          <h1>${escapeHtml(m.title)}</h1>
          ${m.tagline ? `<div class="detail-tagline">"${escapeHtml(m.tagline)}"</div>` : ""}

          <div class="detail-meta-row">
            <span class="meta-badge">${escapeHtml(m.year)}</span>
            <span class="meta-badge">${escapeHtml(m.runtime)}</span>
            <span class="meta-badge">${escapeHtml(m.language)}</span>
            ${m.genreNames.map((g) => `<span class="meta-badge">${escapeHtml(g)}</span>`).join("")}
          </div>

          <div class="tmdb-box">
            <div class="tmdb-header">
              <span>TMDB User Score (${m.voteCount.toLocaleString()} votes)</span>
              <span class="tmdb-score">&#9733; ${m.rating ? m.rating.toFixed(1) : "NR"} / 10</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${ratingPercent}%;"></div>
            </div>
          </div>

          <div class="hero-buttons" style="margin-bottom: 22px;">
            <button type="button" class="btn-primary" data-action="watch-trailer" data-id="${m.id}">
              &#9658; ${m.trailerKey ? "Watch Official Trailer" : "Trailer Preview"}
            </button>
            <button type="button" class="btn-outline" data-action="toggle-watchlist" data-id="${m.id}">
              ${saved ? "&#10003; Saved in Watchlist" : "+ Add to Watchlist"}
            </button>
          </div>

          <div class="detail-section">
            <h3>Director</h3>
            <p style="color: #ffffff; font-weight: 500;">${escapeHtml(m.director)}</p>
          </div>

          <div class="detail-section">
            <h3>Plot Synopsis</h3>
            <p>${escapeHtml(m.plot)}</p>
          </div>

          <div class="detail-section" style="margin-bottom: 0;">
            <h3>Top Cast</h3>
            ${m.cast.length > 0 ? `
              <div class="cast-grid">
                ${m.cast
                  .map(
                    (actor) => `
                    <div class="cast-card">
                      ${actor.profileUrl
                        ? `<img class="cast-avatar-img" src="${escapeHtml(actor.profileUrl)}" alt="${escapeHtml(actor.name)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
                           <div class="cast-avatar" style="display: none;">${escapeHtml(actor.initials)}</div>`
                        : `<div class="cast-avatar">${escapeHtml(actor.initials)}</div>`}
                      <div class="cast-name">${escapeHtml(actor.name)}</div>
                      <div class="cast-role">${escapeHtml(actor.role)}</div>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            ` : `<p>Cast details unavailable for this title.</p>`}
          </div>
        </div>
      </div>

      ${m.similar && m.similar.length > 0 ? `
        <div class="section-header">
          <div>
            <h2 class="section-title">Similar Movies</h2>
            <p class="section-subtitle">Recommended by TMDB based on "${escapeHtml(m.title)}"</p>
          </div>
        </div>
        <div class="movie-grid">
          ${m.similar.map(createMovieCard).join("")}
        </div>
      ` : ""}
    </section>
  `;
}

/* =========================================================================
   8. VIEW 4: EMPTY RESULTS, ERROR STATE & MOBILE RESPONSIVE PREVIEW
========================================================================= */
function renderEmptyDemoCard() {
  return `
    <div class="state-card">
      <div class="state-icon">&#128269;</div>
      <h3>No Movies Found</h3>
      <p>No results matched your search query "xyz123". Please check the spelling or try searching for another movie title.</p>
      <button type="button" class="btn-primary" data-action="clear-search">Clear Search</button>
    </div>
  `;
}

function renderMobilePreview() {
  const previewList = (state.trendingMovies.length > 0 ? state.trendingMovies : state.popularMovies).slice(0, 4);

  return `
    <div class="mobile-preview-wrap">
      <div style="display: flex; align-items: center; gap: 10px;">
        <span style="font-size: 13px; color: #cccccc; font-weight: 500;">Mobile View (360px)</span>
        <button type="button" class="genre-btn ${state.mobileEmptyMode ? "active" : ""}" data-action="toggle-mobile-empty">
          ${state.mobileEmptyMode ? "Show Mobile Grid" : "Preview Empty State"}
        </button>
      </div>

      <div class="phone-frame">
        <div class="phone-status">
          <span>9:41</span>
          <span>5G &#128267;</span>
        </div>

        <div class="phone-nav">
          <div style="display: flex; align-items: center; gap: 6px;">
            <div class="logo-circle" style="width: 26px; height: 26px; font-size: 13px;">C</div>
            <strong style="font-size: 14px;">Cine<span style="color: #e50914;">Verse</span></strong>
          </div>
          <span style="font-size: 18px; color: #cccccc;">&#9776;</span>
        </div>

        <div class="phone-body">
          <input
            type="text"
            class="search-input"
            readonly
            value="${state.mobileEmptyMode ? "xyz123" : "Trending on TMDB"}"
            style="width: 100%; padding: 9px 12px; font-size: 12px;"
          />

          ${state.mobileEmptyMode || previewList.length === 0 ? `
            <div style="text-align: center; padding: 48px 14px;">
              <div class="state-icon" style="width: 46px; height: 46px; font-size: 20px;">&#128269;</div>
              <h4 style="font-size: 15px; margin-bottom: 6px;">No Movies Found</h4>
              <p style="font-size: 12px; color: #cccccc; margin-bottom: 14px;">Try another search term.</p>
              <button type="button" class="btn-primary" style="padding: 8px 14px; font-size: 12px;" data-action="toggle-mobile-empty">Reset Preview</button>
            </div>
          ` : `
            <div class="phone-grid">
              ${previewList
                .map(
                  (m) => `
                  <div class="phone-card" data-action="open-detail" data-id="${m.id}">
                    <div class="phone-poster">
                      <span class="poster-badge" style="font-size: 10px; padding: 2px 6px;">&#9733; ${m.rating ? m.rating.toFixed(1) : "NR"}</span>
                      ${renderPosterImage(m, m.title)}
                    </div>
                    <div class="phone-card-info">
                      <div class="phone-card-title">${escapeHtml(m.title)}</div>
                      <div style="color: #cccccc;">${escapeHtml(m.year)} &bull; ${escapeHtml(m.genreNames[0])}</div>
                    </div>
                  </div>
                `
                )
                .join("")}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

function renderView4() {
  const errorMsg =
    state.apiError || "Unable to reach TMDB API. Verify your backend server and TMDB_AUTH_KEY.";

  return `
    <section class="fade-in">
      <div class="section-header">
        <div>
          <h1 class="section-title">Empty Results, Error &amp; Mobile View</h1>
          <p class="section-subtitle">UI states for edge cases and mobile screen responsiveness</p>
        </div>
      </div>

      <div class="view4-tabs">
        <button type="button" class="genre-btn ${state.view4Mode === "all" ? "active" : ""}" data-action="view4-mode" data-mode="all">Show All Together</button>
        <button type="button" class="genre-btn ${state.view4Mode === "empty" ? "active" : ""}" data-action="view4-mode" data-mode="empty">Only Empty State</button>
        <button type="button" class="genre-btn ${state.view4Mode === "error" ? "active" : ""}" data-action="view4-mode" data-mode="error">Only Error State</button>
      </div>

      ${state.view4Mode === "all"
        ? `
          <div class="view4-grid">
            <div class="state-stack">
              ${renderEmptyDemoCard()}
              ${renderErrorCard(errorMsg, "retry-view4")}
            </div>
            ${renderMobilePreview()}
          </div>
        `
        : state.view4Mode === "empty"
          ? renderEmptyDemoCard()
          : renderErrorCard(errorMsg, "retry-view4")}
    </section>
  `;
}

/* =========================================================================
   9. MAIN RENDER & NAVIGATION SYNC
========================================================================= */
function renderCurrentView() {
  const container = document.getElementById("app-container");

  if (state.currentView === 1) container.innerHTML = renderHomeView();
  else if (state.currentView === 2) container.innerHTML = renderGridView();
  else if (state.currentView === 3) container.innerHTML = renderDetailView();
  else if (state.currentView === 4) container.innerHTML = renderView4();

  updateNavbarUI();
  bindDynamicForms();
}

function updateNavbarUI() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.view) === state.currentView);
  });

  document.getElementById("nav-discover").classList.toggle("active", state.currentView === 1);
  document
    .getElementById("nav-movies")
    .classList.toggle(
      "active",
      (state.currentView === 2 || state.currentView === 3) &&
        state.gridMode !== "top" &&
        state.gridMode !== "watchlist"
    );
  document
    .getElementById("nav-top")
    .classList.toggle("active", state.currentView === 2 && state.gridMode === "top");
  document
    .getElementById("nav-watchlist")
    .classList.toggle("active", state.currentView === 2 && state.gridMode === "watchlist");

  const badge = document.getElementById("watchlist-badge");
  if (badge) {
    badge.textContent = String(state.watchlist.length);
  }

  const signInBtn = document.getElementById("signin-btn");
  if (signInBtn) {
    if (state.user) {
      signInBtn.innerHTML = `
        <img src="./assets/userDP.png" alt="User" class="signin-avatar" onerror="this.style.display='none'" />
        <span>${escapeHtml(state.user.name)}</span>
      `;
    } else {
      signInBtn.textContent = "Sign In";
    }
  }
}

function switchView(viewNumber) {
  if (viewNumber === 3 && !state.selectedMovieDetail && !state.isDetailLoading) {
    const fallback = state.selectedMovieId || state.trendingMovies[0]?.id || state.popularMovies[0]?.id;
    if (fallback) {
      openMovieDetail(fallback);
      return;
    }
  }

  state.currentView = viewNumber;
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =========================================================================
   10. MODALS (TRAILER, WATCH PARTY, SIGN IN)
========================================================================= */
function openModal(html, wide = false) {
  const modalBox = document.getElementById("modal-box");
  modalBox.classList.toggle("modal-wide", wide);
  modalBox.innerHTML = html;
  document.getElementById("modal-overlay").classList.add("open");
}

function closeModal() {
  const overlay = document.getElementById("modal-overlay");
  const box = document.getElementById("modal-box");
  overlay.classList.remove("open");
  box.innerHTML = "";
}

async function openTrailerModal(movieId) {
  const id = Number(movieId);
  const summary = findKnownMovie(id);
  const title = summary ? summary.title : "Movie";

  openModal(
    `
    <h3 style="margin-bottom: 12px;">${escapeHtml(title)} — Official Trailer</h3>
    <div class="trailer-frame-wrap" style="display: flex; align-items: center; justify-content: center;">
      <span class="spinner"></span>
      <span style="font-size: 13px; color: #cccccc;">Fetching trailer from TMDB...</span>
    </div>
    <button type="button" class="btn-outline" style="width: 100%;" id="modal-close-btn">Close</button>
    `,
    true
  );

  try {
    let detail = state.detailsCache.get(id);
    if (!detail) {
      const raw = await MovieAPI.getMovieDetails(id);
      detail = MovieAPI.normalizeMovieDetails(raw, state.genreMap);
      state.detailsCache.set(id, detail);
    }

    const modalOverlay = document.getElementById("modal-overlay");
    if (!modalOverlay.classList.contains("open")) return;

    if (detail.trailerKey) {
      openModal(
        `
        <h3 style="margin-bottom: 12px;">${escapeHtml(detail.title)} — ${escapeHtml(detail.trailerName || "Official Trailer")}</h3>
        <div class="trailer-frame-wrap">
          <iframe
            src="https://www.youtube.com/embed/${encodeURIComponent(detail.trailerKey)}?autoplay=1&rel=0"
            title="${escapeHtml(detail.title)} Trailer"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
        <button type="button" class="btn-primary" style="width: 100%;" id="modal-close-btn">Close Trailer</button>
        `,
        true
      );
    } else {
      openModal(
        `
        <h3 style="margin-bottom: 10px;">${escapeHtml(detail.title)}</h3>
        <div style="height: 190px; border-radius: 10px; background: ${detail.fallbackBg}; display: flex; flex-direction: column; align-items: center; justify-content: center; margin-bottom: 16px; border: 1px solid #3a3a3a; padding: 16px; text-align: center;">
          <div style="font-size: 30px; margin-bottom: 6px;">&#127916;</div>
          <div style="font-size: 14px; font-weight: 600;">No YouTube trailer listed on TMDB</div>
          <div style="font-size: 12px; color: #cccccc; margin-top: 4px;">Released ${escapeHtml(detail.year)} &bull; ${escapeHtml(detail.runtime)}</div>
        </div>
        <button type="button" class="btn-primary" style="width: 100%;" id="modal-close-btn">Close</button>
        `
      );
    }
  } catch (error) {
    openModal(`
      <h3 style="margin-bottom: 8px;">Trailer Unavailable</h3>
      <p style="font-size: 13px; color: #cccccc; margin-bottom: 16px;">${escapeHtml(error.message)}</p>
      <button type="button" class="btn-primary" style="width: 100%;" id="modal-close-btn">Close</button>
    `);
  }
}

function openWatchPartyModal() {
  const movie =
    state.selectedMovieDetail ||
    state.trendingMovies[0] ||
    state.popularMovies[0] || { title: "Tonight's Feature" };
  const roomCode = "CINE-" + Math.random().toString(36).substring(2, 6).toUpperCase() + "-PARTY";

  openModal(`
    <h3 style="margin-bottom: 8px;">Watch Party Room</h3>
    <p style="font-size: 13px; color: #cccccc; margin-bottom: 16px;">
      Share this room code with friends to watch <strong>${escapeHtml(movie.title)}</strong> together:
    </p>
    <div style="background: #121212; border: 1px solid #333; border-radius: 8px; padding: 12px; text-align: center; font-size: 18px; font-weight: 700; color: #e50914; margin-bottom: 16px; letter-spacing: 1px;">
      ${roomCode}
    </div>
    <button type="button" class="btn-primary" style="width: 100%;" id="watch-party-done">Copy Code &amp; Close</button>
  `);

  document.getElementById("watch-party-done").addEventListener("click", () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(roomCode).catch(() => {});
    }
    closeModal();
    showToast(`Watch Party room ${roomCode} ready!`);
  });
}

function openSignInModal() {
  if (state.user) {
    openModal(`
      <h3 style="margin-bottom: 8px;">Signed in as ${escapeHtml(state.user.name)}</h3>
      <p style="font-size: 13px; color: #cccccc; margin-bottom: 18px;">${escapeHtml(state.user.email)}</p>
      <div style="display: flex; gap: 10px;">
        <button type="button" class="btn-outline" style="flex: 1;" id="signout-confirm-btn">Sign Out</button>
        <button type="button" class="btn-primary" style="flex: 1;" id="modal-close-btn">Close</button>
      </div>
    `);

    document.getElementById("signout-confirm-btn").addEventListener("click", () => {
      saveUser(null);
      updateNavbarUI();
      closeModal();
      showToast("Signed out.");
    });
    return;
  }

  openModal(`
    <h3 style="margin-bottom: 14px;">Sign In to CineVerse</h3>
    <form id="signin-form">
      <input type="text" id="signin-name" required placeholder="Display name" class="search-input" style="width: 100%; margin-bottom: 10px;" />
      <input type="email" id="signin-email" required placeholder="Email address" class="search-input" style="width: 100%; margin-bottom: 10px;" />
      <input type="password" required placeholder="Password" class="search-input" style="width: 100%; margin-bottom: 16px;" />
      <button type="submit" class="btn-primary" style="width: 100%;">Sign In</button>
    </form>
  `);

  document.getElementById("signin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("signin-name").value.trim() || "Movie Fan";
    const email = document.getElementById("signin-email").value.trim();
    saveUser({ name, email });
    updateNavbarUI();
    closeModal();
    showToast(`Welcome, ${name}!`);
  });
}

/* =========================================================================
   11. EVENT LISTENERS & DELEGATION
========================================================================= */
function bindDynamicForms() {
  const homeForm = document.getElementById("home-search-form");
  if (homeForm) {
    homeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("home-search-input");
      state.searchText = input ? input.value : "";
      state.gridMode = state.searchText.trim() ? "search" : "popular";
      state.currentView = 2;
      renderCurrentView();
      loadGridMovies(1);
    });
  }

  const gridForm = document.getElementById("grid-search-form");
  if (gridForm) {
    gridForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearTimeout(searchDebounceTimer);
      const input = document.getElementById("grid-search-input");
      state.searchText = input ? input.value : "";
      if (state.gridMode !== "watchlist") {
        state.gridMode = state.searchText.trim() ? "search" : "popular";
      }
      loadGridMovies(1);
    });
  }

  const gridInput = document.getElementById("grid-search-input");
  if (gridInput) {
    gridInput.addEventListener("input", (e) => {
      state.searchText = e.target.value;
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        if (state.gridMode !== "watchlist") {
          state.gridMode = state.searchText.trim() ? "search" : "popular";
        }
        loadGridMovies(1);
      }, 420);
    });
  }

  const sortDropdown = document.getElementById("sort-dropdown");
  if (sortDropdown) {
    sortDropdown.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      if (state.gridMode === "search" || state.gridMode === "watchlist") {
        state.gridMovies = filterAndSortLocalMovies(state.gridMovies);
        renderGridRegionOrView();
      } else {
        state.gridMode = "discover";
        loadGridMovies(1);
      }
    });
  }
}

document.getElementById("app-container").addEventListener("click", async (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;

  const action = target.dataset.action;

  if (action === "toggle-watchlist") {
    event.stopPropagation();
    toggleWatchlist(target.dataset.id);
    return;
  }

  if (action === "open-detail") {
    openMovieDetail(target.dataset.id);
    return;
  }

  if (action === "watch-trailer") {
    openTrailerModal(target.dataset.id);
    return;
  }

  if (action === "select-hero") {
    state.heroIndex = Number(target.dataset.index) || 0;
    renderCurrentView();
    startHeroRotation();
    return;
  }

  if (action === "home-genre") {
    state.selectedGenreId = target.dataset.genre || "";
    state.searchText = "";
    state.gridMode = state.selectedGenreId ? "discover" : "popular";
    state.currentView = 2;
    renderCurrentView();
    loadGridMovies(1);
    return;
  }

  if (action === "grid-genre") {
    state.selectedGenreId = target.dataset.genre || "";
    if (state.gridMode !== "watchlist" && !state.searchText.trim()) {
      state.gridMode = state.selectedGenreId ? "discover" : "popular";
    }
    renderCurrentView();
    loadGridMovies(1);
    return;
  }

  if (action === "browse-popular") {
    state.searchText = "";
    state.selectedGenreId = "";
    state.sortBy = "popularity.desc";
    state.gridMode = "popular";
    state.currentView = 2;
    renderCurrentView();
    loadGridMovies(1);
    return;
  }

  if (action === "browse-top") {
    state.searchText = "";
    state.selectedGenreId = "";
    state.gridMode = "top";
    state.currentView = 2;
    renderCurrentView();
    loadGridMovies(1);
    return;
  }

  if (action === "clear-search") {
    state.searchText = "";
    state.selectedGenreId = "";
    state.sortBy = "popularity.desc";
    state.gridMode = "popular";
    state.currentView = 2;
    renderCurrentView();
    loadGridMovies(1);
    showToast("Filters reset! Showing popular TMDB movies.");
    return;
  }

  if (action === "change-page") {
    const nextPage = Number(target.dataset.page);
    if (nextPage >= 1 && nextPage <= state.gridTotalPages) {
      loadGridMovies(nextPage);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    return;
  }

  if (action === "go-back") {
    switchView(state.previousView === 3 ? 2 : state.previousView);
    return;
  }

  if (action === "view4-mode") {
    state.view4Mode = target.dataset.mode || "all";
    renderCurrentView();
    return;
  }

  if (action === "toggle-mobile-empty") {
    state.mobileEmptyMode = !state.mobileEmptyMode;
    renderCurrentView();
    return;
  }

  if (action === "retry-init" || action === "retry-view4") {
    state.isRetrying = true;
    renderCurrentView();
    await initializeApp();
    state.isRetrying = false;
    renderCurrentView();
    if (state.apiError) {
      showToast(state.apiError);
    } else {
      showToast("Connected to TMDB successfully!");
    }
    return;
  }

  if (action === "retry-grid") {
    loadGridMovies(state.gridPage || 1);
    return;
  }

  if (action === "retry-detail" && state.selectedMovieId) {
    openMovieDetail(state.selectedMovieId);
  }
});

// Navbar bindings
document.getElementById("brand-btn").addEventListener("click", () => switchView(1));
document.getElementById("nav-discover").addEventListener("click", () => switchView(1));
document.getElementById("nav-movies").addEventListener("click", () => {
  state.gridMode = state.searchText.trim() ? "search" : state.selectedGenreId ? "discover" : "popular";
  switchView(2);
  if (state.gridMovies.length === 0 || state.gridMode === "popular") {
    loadGridMovies(1);
  }
});
document.getElementById("nav-top").addEventListener("click", () => {
  state.searchText = "";
  state.selectedGenreId = "";
  state.gridMode = "top";
  switchView(2);
  loadGridMovies(1);
});
document.getElementById("nav-watchlist").addEventListener("click", () => {
  state.searchText = "";
  state.selectedGenreId = "";
  state.gridMode = "watchlist";
  switchView(2);
  loadGridMovies(1);
});
document.getElementById("nav-party").addEventListener("click", openWatchPartyModal);
document.getElementById("signin-btn").addEventListener("click", openSignInModal);
document.getElementById("nav-search-btn").addEventListener("click", () => {
  if (state.currentView !== 1 && state.currentView !== 2) {
    switchView(2);
  }
  setTimeout(() => {
    const input =
      document.getElementById("home-search-input") || document.getElementById("grid-search-input");
    if (input) input.focus();
  }, 80);
});

// Bottom Report Switcher Bar
function toggleReportBar(show) {
  document.getElementById("report-bar").classList.toggle("hidden", !show);
  document.getElementById("restore-bar-btn").classList.toggle("hidden", show);
}

document.getElementById("report-bar").addEventListener("click", (e) => {
  const tabBtn = e.target.closest(".tab-btn");
  if (tabBtn) {
    switchView(Number(tabBtn.dataset.view));
  }
});

document.getElementById("hide-bar-btn").addEventListener("click", () => toggleReportBar(false));
document.getElementById("restore-bar-btn").addEventListener("click", () => toggleReportBar(true));

// Modal close interactions
document.getElementById("modal-overlay").addEventListener("click", (e) => {
  if (e.target.id === "modal-overlay" || e.target.id === "modal-close-btn") {
    closeModal();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const modal = document.getElementById("modal-overlay");
    if (modal.classList.contains("open")) {
      closeModal();
    } else {
      const isHidden = document.getElementById("report-bar").classList.contains("hidden");
      toggleReportBar(isHidden);
    }
  }
});

// Boot the application
initializeApp();
