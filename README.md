Note: this is not the project synopsis, just a README. For the synopsis, refer to Synopsis.md
# 🎬 Cine Verse

An animated movie search platform that lets you search for movies and instantly view rich details — poster, plot, cast, genre, release year, and ratings — powered by the TMDB API, with smooth, engaging UI transitions throughout.

## ✨ Features

- 🔍 Real-time movie search with debounced input
- 🎞️ Detailed movie view — poster, plot, cast, genre, rating, release year
- 🎬 Smooth animated transitions for search results, loading, and error states
- 📱 Fully responsive design (desktop and mobile)
- ⚠️ Graceful handling of empty results, invalid queries, and API errors

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Data Source | [TMDB API](https://www.themoviedb.org/documentation/api) |
| Animation | CSS Transitions / Framer Motion / GSAP |
| Styling | CSS3 / Tailwind CSS (optional) |


## 📸 Demo
![Landing page](<./Code/assets/readme/Screenshot 2026-12-01 225831.png>)
![Top rated movies](<./Code/assets/readme/Screenshot 2026-12-01 225929.png>)
![Movie Description](<./Code/assets/readme/Screenshot 2026-12-01 230002.png>)
![Empty Result and Errors](<./Code/assets/readme/Screenshot 2026-12-01 230042.png>)

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) installed 
- A free TMDB API key — [get one here](https://www.themoviedb.org/settings/api)

### Installation

```bash
# Clone the repo
git clone https://github.com/mishra-buddh/cine-verse.git

# Navigate into the project folder
cd cine-verse/code/backend

# Install dependencies
npm install
```

### Environment Setup

Create a `.env` file in the root directory and add your TMDB authentication key:

```
TMDB_AUTH_KEY= [your_auth_key_here]
```


### Run the App

```bash
npm start
```

The app should now be running at `http://localhost:5000` (or whichever port your dev server uses).

## 📁 Project Structure

```
  Cine-Verse/
    ├──Assignments/
    │
    ├── Code/
    │    ├── assets/                          # Shared/backup project media assets
    │    │
    │    ├── backend/                         # Express proxy server for TMDB API & static hosting
    │    │   ├── script/
    │    │   │   └── server.js                # Express server, TMDB REST endpoints & static file serving
    │    │   ├── .env                         # Environment variables (TMDB_AUTH_KEY)
    │    │   ├── package.json                 # Backend dependencies & start script
    │    │   └── package-lock.json
    │    │
    │    └── frontend/                        # Client-side CineVerse web application
    │        ├── assets/                      # Frontend images & navbar icons
    │        │   ├── navbar/
    │        │   │   └── logo_no_undername.png
    │        ├── css/
    │        │   └── style.css                # Dark theme styling, grid cards, modals & responsive layout
    │        ├── js/
    │        │   ├── api.js                   # Backend API client, TMDB image helpers & data normalizers
    │        │   └── script.js                # UI state, multi-view rendering, search, watchlist & modals
    │        ├── pages/                       # Reserved for additional standalone pages
    │        └── index.html                   # Main HTML entry point
    │
    ├── .gitignore
    │
    ├── Readme.md
    │
    ├── Software Requirements Specification (SRS)
    │
    └── Synopsis.md

```

## 🔮 Future Enhancements

- User authentication and personalised watchlists
- Dark/light theme toggle

## 📄 License

[----------------------------------------------------------------]

## 🙌 Acknowledgements
 
- [TMDB](https://www.themoviedb.org/) for the movie data API
