
// const AUTH_KEY = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJiOTNkMTg2MWY3ZTRiYTQxZDFjY2QwOTE4Mzk4M2ZmMCIsIm5iZiI6MTc5NTU0Njc5Mi4wMiwic3ViIjoiNmIwNWRlYTgyYjEzNTBmYmI4M2EwMjBlIiwic2NvcGVzIjpbImFwaV9yZWFkIl0sInZlcnNpb24iOjF9.Oe-66o_fLFDu9NZC3P7tyJpCvYP_IN0rAZrebA9ZNUQ";

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

const AUTH_KEY = process.env.TMDB_AUTH_KEY;
app.use(cors());
app.use(express.json());

// Popular movies
app.get("/movies/popular", async (req, res) => {

    try {
        const response = await fetch(
            "https://api.themoviedb.org/3/movie/popular",
            {
                headers: {
                    Authorization: `Bearer ${AUTH_KEY}`
                }
            }
        );
        if (!response.ok) {
            return res.status(response.status).json({
                error: "TMDB API request failed"
            });
        }
        
        const data = await response.json();

        res.json(data);

    } catch (error) {
        res.status(500).json({
            error: "Failed to fetch popular movies"
        });
    }

});

// Top rated movies
app.get("/movies/top", async (req, res) => {
    try {
        const response = await fetch(
            "https://api.themoviedb.org/3/movie/top_rated",
            {
                headers: {
                    Authorization: `Bearer ${AUTH_KEY}`
                }
            }
        );
        if (!response.ok) {
            return res.status(response.status).json({
                error: "TMDB API request failed"
            });
        }

        const data = await response.json();
        res.json(data);
    } catch(error) {
        res.status(500).json({
            error: "Failed to fetch top movies"
        });
    }
});

// Search Movie
// app.get("/movie/search", async (req,res) => {
//     try {
//         const response = await fetch(
//             "https://api.themoviedb.org/3/movie/"
//         )
//     }
// })
app.listen(5000, () => {
    console.log("Server running on port 5000");
});

