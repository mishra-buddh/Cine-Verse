import * as MovieAPI from "./api.js"


let populars = await MovieAPI.getPopularMovies();
let banner = document.getElementById("banners");

let movies = populars.map(movie => movie.backdrop_path).filter(path => path !== null);

let currentPosterIndex = 0;
const imageBaseURL = "https://image.tmdb.org/t/p/original";
function changePoster() {

    banner.style.opacity = 0;

    setTimeout(() => {

        banner.src = imageBaseURL + movies[currentPosterIndex];

        banner.style.opacity = 1;

        currentPosterIndex = (currentPosterIndex + 1) % movies.length;

    }, 500);
}

// Display the first poster
changePoster();

// Change poster every 5 seconds
setInterval(changePoster, 5000);
