const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// Popular movies
app.get("/movies/popular", async (req, res) => {

    try {
        const response = await fetch(
            "https://api.themoviedb.org/3/movie/popular",
            {
                headers: {
                    Authorization: `Bearer ${process.env.TMDB_API_KEY}`
                }
            }
        );

        const data = await response.json();

        res.json(data);

    } catch (error) {
        res.status(500).json({
            error: "Failed to fetch popular movies"
        });
    }

});

app.listen(5000, () => {
    console.log("Server running on port 5000");
});

