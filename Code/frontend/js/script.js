import * as MovieAPI from "./api.js"


let populars = await MovieAPI.getPopularMovies();
let banner = document.getElementById("banners");

let bannerPoster = document.getElementById("banner-poster");

let currentPosterIndex = 0;
const imageBaseURL = "https://image.tmdb.org/t/p/original";
function changePoster() {
    
    banner.style.opacity = 0;
    setTimeout(() => {
        bannerPoster.innerHTML = 
        `<img src="${imageBaseURL + populars[currentPosterIndex].backdrop_path}" alt="Poster">`;
        banner.style.opacity = 1;
        currentPosterIndex = (currentPosterIndex+1) % populars.length;
        setTimeout(changePoster, 5000);
    }, 5000);


    // banner.style.opacity = 0;
    
    // setTimeout(() => {
    //     displayPosterDetails();    
        
    //     banner.src = imageBaseURL + populars[currentPosterIndex].backdrop_path;
    //     banner.style.opacity = 1;
    //     currentPosterIndex = (currentPosterIndex + 1) % populars.length;
        
        
    //     setTimeout(changePoster, 5000);
        
    // }, 5000);
}
function displayPosterDetails() {
    const currentMovie = populars[currentPosterIndex];

    let movieName = document.getElementById("banner-details");
    movieName.innerHTML = 
        `<span>${currentMovie.title}</span>`;
    // movieName.innerHTML = `<p>${currentMovie.title}</p>`;
    // movieName.style.opacity = 1;
    
    // let movieDescription = document.getElementById("movie-description");
    // movieDescription.innerHTML = `<p>${currentMovie.overview}</p>`;
    // movieName.style.opacity = 1;
    
    // let movieData = document.getElementById("rev-genre-year");
    // movieData.innerHTML = 
    // `<div>${currentMovie.vote_average}</div><div>${currentMovie.release_date}</div>`;
    movieName.style.opacity = 1;
}

changePoster();

function getMovieCards(genre = "all") {
    let movieList;

}

function displayMovieCards() {
    // let movieList = getMovieCards()
    let movieList = [
    {
      "adult": false,
      "backdrop_path": "/cKvDv2LpwVEqbdXWoQl4XgGN6le.jpg",
      "genre_ids": [28, 878, 12],
      "id": 1726,
      "title": "Iron Man",
      "original_language": "en",
      "original_title": "Iron Man",
      "overview": "After being held captive in an Afghan cave, billionaire engineer Tony Stark creates a unique weaponized suit of armor to fight evil.",
      "popularity": 181.7538,
      "poster_path": "/78lPtwv72eTNqFW9COBYI0dWDJa.jpg",
      "release_date": "2008-04-30",
      "softcore": false,
      "video": false,
      "vote_average": 7.668,
      "vote_count": 29338
    },
    {
      "adult": false,
      "backdrop_path": "/oRsu3HqtGOQlPZIIT0XLYGf0Z60.jpg",
      "genre_ids": [878, 28, 12],
      "id": 1300968,
      "title": "The Hunger Games: Sunrise on the Reaping",
      "original_language": "en",
      "original_title": "The Hunger Games: Sunrise on the Reaping",
      "overview": "Return to the world of Panem 24 years before Katniss Everdeen volunteers in her sister's place, commencing on the morning of the reaping of the 50th Hunger Games, also known as the Second Quarter Quell.",
      "popularity": 293.926,
      "poster_path": "/5ffVOGY3x3Sn3jovzvycJeizpks.jpg",
      "release_date": "2026-11-18",
      "softcore": false,
      "video": false,
      "vote_average": 7.642,
      "vote_count": 498
    },
    {
      "adult": false,
      "backdrop_path": "/c7btGYblBnfAaw713WvFM0Kimc7.jpg",
      "genre_ids": [12, 28, 14],
      "id": 1368337,
      "title": "The Odyssey",
      "original_language": "en",
      "original_title": "The Odyssey",
      "overview": "Odysseus, the legendary King of Ithaca, embarks on a long and perilous journey home following the Trojan War. Throughout his voyage, he is forced to confront the whims of gods, mythological monsters, and trials that stretch both his cunning and his humanity to the breaking point.",
      "popularity": 235.0188,
      "poster_path": "/5rhTDKUhPYvpdQIijFIs5VoWsON.jpg",
      "release_date": "2026-07-15",
      "softcore": false,
      "video": false,
      "vote_average": 8.036,
      "vote_count": 5696
    },
    {
      "adult": false,
      "backdrop_path": "/r08LxMJCbf1SiJIWeyH9aJmdqwC.jpg",
      "genre_ids": [878, 28, 12],
      "id": 969681,
      "title": "Spider-Man: Brand New Day",
      "original_language": "en",
      "original_title": "Spider-Man: Brand New Day",
      "overview": "Fighting crime full-time as Spider-Man in a world that doesn't remember him—and the pressure of seeing his old friends move on without him—sparks a change in Peter Parker he may not have the power to control. But that transformation might also be the only thing that can stop a shocking new threat to the city and those he loves - a powerful villain no one can even see.",
      "popularity": 251.0913,
      "poster_path": "/bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg",
      "release_date": "2026-07-29",
      "softcore": false,
      "video": false,
      "vote_average": 8.45,
      "vote_count": 7245
    },
    {
      "adult": false,
      "backdrop_path": "/rObL4of4eFA8yWaN9pRFo9aOVNi.jpg",
      "genre_ids": [878, 28, 12],
      "id": 1003596,
      "title": "Avengers: Doomsday",
      "original_language": "en",
      "original_title": "Avengers: Doomsday",
      "overview": "Beloved heroes from three distinct universes are set on a deadly collision course and face an existential threat unlike anything they've ever encountered.",
      "popularity": 267.8189,
      "poster_path": "/jzPwsojjFStf5lR5Nm07w2hH56G.jpg",
      "release_date": "2026-12-16",
      "softcore": false,
      "video": false,
      "vote_average": 0,
      "vote_count": 0
    },
    {
      "adult": false,
      "backdrop_path": "/seAIZLEq2Il2psjMUREDbSdRmbu.jpg",
      "genre_ids": [18, 28, 14, 878],
      "id": 801688,
      "title": "Kalki 2898-AD",
      "original_language": "te",
      "original_title": "కల్కి 2898-ఎ.డి",
      "overview": "In the year 2898 AD, around 6000 years after Kurukshetra war, Ashwatthama gears up for his final battle of redemption at the sign of hope in a dystopian world and Bhairava, a wisecracking and self-interested bounty hunter, tired of the perilous life becomes the hurdle in the process.",
      "popularity": 171.2747,
      "poster_path": "/xRKmgcRUpjDubuWdHWpnXsdytY5.jpg",
      "release_date": "2024-06-26",
      "softcore": false,
      "video": false,
      "vote_average": 6.424,
      "vote_count": 218
    },
    {
      "adult": false,
      "backdrop_path": "/4ZQoQ5OeTHI2gsKMwRhb6UStG6y.jpg",
      "genre_ids": [28, 14],
      "id": 1153576,
      "title": "Street Fighter",
      "original_language": "en",
      "original_title": "Street Fighter",
      "overview": "In 1993, estranged Street Fighters Ryu and Ken Masters are thrown back into combat when the mysterious Chun-Li recruits them for the next World Warrior Tournament: a brutal clash of fists, fate, and fury. But behind this battle royale lies a deadly conspiracy that forces them to face off against each other and the demons of their past. And if they don't, it's GAME OVER!",
      "popularity": 220.7418,
      "poster_path": "/dJPT2Uf12X6aFg8i5N67NTpIZ9t.jpg",
      "release_date": "2026-10-13",
      "softcore": false,
      "video": false,
      "vote_average": 6.409,
      "vote_count": 444
    },
    {
      "adult": false,
      "backdrop_path": "/yE766yhgg98tKwTKd8CyNvAtmn6.jpg",
      "genre_ids": [12, 53],
      "id": 1263337,
      "title": "Heart of the Beast",
      "original_language": "en",
      "original_title": "Heart of the Beast",
      "overview": "After a harrowing plane crash, Special Forces officer James Belmont and his combat dog, Odin, find themselves stranded deep in the Alaskan wilderness. Together, they are forced into a brutal fight for survival against the elements.",
      "popularity": 171.108,
      "poster_path": "/6sYemVUn79UPKz1ZsSG6kPU4RVy.jpg",
      "release_date": "2026-09-23",
      "softcore": false,
      "video": false,
      "vote_average": 7.945,
      "vote_count": 1351
    },
    {
      "adult": false,
      "backdrop_path": "/mX6cdV5VOddthRJGmpengU9Wsjo.jpg",
      "genre_ids": [27, 14],
      "id": 1741617,
      "title": "Hansel & Gretel's Halloween",
      "original_language": "en",
      "original_title": "Hansel & Gretel's Halloween",
      "overview": "On Halloween night, six teens enter a candy-coated labyrinth from the tale of Hansel and Gretel, where a deadly Witch turns temptation into traps-and resisting the sweetest lure is their only way out.",
      "popularity": 149.0346,
      "poster_path": "/taNnBPN5FrJqYxsiJIqAL0KhqZ.jpg",
      "release_date": "2026-08-01",
      "softcore": false,
      "video": false,
      "vote_average": 6.65,
      "vote_count": 10
    },
    {
      "adult": false,
      "backdrop_path": "/vqNSvCFknXObgqn7nOFrJVEeGht.jpg",
      "genre_ids": [27, 878, 12],
      "id": 1423191,
      "title": "Resident Evil",
      "original_language": "en",
      "original_title": "Resident Evil",
      "overview": "Medical courier Bryan unwittingly finds himself fighting for survival as one fateful, horrifying night collapses around him in chaos.",
      "popularity": 131.326,
      "poster_path": "/gAgWJhUSQWCgtKR8170nMkYlBda.jpg",
      "release_date": "2026-09-16",
      "softcore": false,
      "video": false,
      "vote_average": 7.528,
      "vote_count": 2698
    },
    {
      "adult": false,
      "backdrop_path": "/smZ8BT4Vzw4iCEppTLCnN8jNYtn.jpg",
      "genre_ids": [27],
      "id": 1400837,
      "title": "Other Mommy",
      "original_language": "en",
      "original_title": "Other Mommy",
      "overview": "Young Bela forms a relationship with a sinister entity in her home that looks uncannily like her own mother, drawing her into a terrifying and increasingly dark world.",
      "popularity": 114.5944,
      "poster_path": "/fGRNCssTRrhYZxNzykGGCoMsAVq.jpg",
      "release_date": "2026-10-07",
      "softcore": false,
      "video": false,
      "vote_average": 6.585,
      "vote_count": 697
    },
    {
      "adult": false,
      "backdrop_path": "/qqHFLg90IUSoTmSMpKOOW5RyqN3.jpg",
      "genre_ids": [878, 9648, 28],
      "id": 1058424,
      "title": "Hope",
      "original_language": "ko",
      "original_title": "호프",
      "overview": "In the remote South Korean village of Hope Harbor, police chief Bum-seok and officer Sung-ae are called to investigate a mysterious creature wreaking havoc on the community. But all is not as it seems, and perceptions can be misleading. What begins as ignorance plants the seed of disaster, escalating through human conflict into a tragedy of cosmic proportions.",
      "popularity": 108.1171,
      "poster_path": "/6VY1ZKgpsc8CfGsQcCGiYEgHdH0.jpg",
      "release_date": "2026-07-15",
      "softcore": false,
      "video": false,
      "vote_average": 6.918,
      "vote_count": 820
    },
    {
      "adult": false,
      "backdrop_path": "/fnIcdPVaO4JAzfLhv8OVEqFK6a7.jpg",
      "genre_ids": [99],
      "id": 1765072,
      "title": "You Can See Everything",
      "original_language": "en",
      "original_title": "You Can See Everything",
      "overview": "Thirty-four days before she's sent to prison, notorious Silicon Valley founder Elizabeth Holmes invites a skeptical film crew to document her every move. What begins as an intimate portrait of an enigmatic felon becomes a mind-bending three-year journey into the abyss.",
      "popularity": 125.4892,
      "poster_path": "/1CfIdJEAm3m1bgZ0jgjmZRxiCi5.jpg",
      "release_date": "2026-10-16",
      "softcore": false,
      "video": false,
      "vote_average": 8.425,
      "vote_count": 321
    },
    {
      "adult": false,
      "backdrop_path": "/g1bEboMx1a8JCg1jXeDCh24RtgW.jpg",
      "genre_ids": [16, 10751, 35, 12, 14],
      "id": 1595124,
      "title": "Steps",
      "original_language": "en",
      "original_title": "Steps",
      "overview": "After being blamed for disrupting the Royal Ball with a stolen magic wand, a misunderstood stepsister accidentally turns her sister into a frog and must team up with Cinderella and an unlikely ally to save the kingdom and rewrite their fairytale ending.",
      "popularity": 101.6434,
      "poster_path": "/jtfCcWZ3ZyKdgi0u7JVOxEOSSJP.jpg",
      "release_date": "2026-11-20",
      "softcore": false,
      "video": false,
      "vote_average": 7.166,
      "vote_count": 154
    },
    {
      "adult": false,
      "backdrop_path": "/nfcXn5yvBejpbljQIBrTlOMQZoC.jpg",
      "genre_ids": [10752, 18],
      "id": 1458300,
      "title": "The Mosquito Bowl",
      "original_language": "en",
      "original_title": "The Mosquito Bowl",
      "overview": "In the aftermath of Pearl Harbor, four college football stars enlist in the US Marines, discovering the strength of brotherhood and the cost of war.",
      "popularity": 103.2645,
      "poster_path": "/wf5oOf7Em9bBoXniXiXvnGtZ6qs.jpg",
      "release_date": "2026-10-29",
      "softcore": false,
      "video": false,
      "vote_average": 7.485,
      "vote_count": 137
    },
    {
      "adult": false,
      "backdrop_path": "/f1TVhqJJdxMvUsUDuKHS0ekgYkk.jpg",
      "genre_ids": [27, 53, 878],
      "id": 1400940,
      "title": "Clayface",
      "original_language": "en",
      "original_title": "Clayface",
      "overview": "Matt Hagen's meteoric rise from Gotham street kid to Hollywood leading man is tragically cut short when a local crime boss's actions leave him horribly disfigured. Abandoned by his team and with nothing left, Matt seeks out a cutting edge treatment that miraculously returns him to his former self… but also unexpectedly affects his grip on reality, spiraling him down a destructive path of all-consuming revenge.",
      "popularity": 103.4204,
      "poster_path": "/9l1NuFjel2j89hiuiJbsxfblqjy.jpg",
      "release_date": "2026-10-19",
      "softcore": false,
      "video": false,
      "vote_average": 7.4,
      "vote_count": 516
    },
    {
      "adult": false,
      "backdrop_path": "/hWiWUU8GydzJkapzmBL6JMV7J6n.jpg",
      "genre_ids": [16, 14, 10751, 27],
      "id": 1406492,
      "title": "La venganza del Charro Negro",
      "original_language": "es",
      "original_title": "La venganza del Charro Negro",
      "overview": "After several years, the fearsome Charro Negro returns with a new purpose: to take revenge on Leo San Juan and collect a debt that has remained outstanding. To achieve this, he will free some of the supernatural creatures and legends that Leo has faced throughout his adventures, forcing him to reacquaint himself with his former enemies. But this time, the Black Charro has a much more personal goal: his brother, Nando.",
      "popularity": 82.9525,
      "poster_path": "/tLshatfzePSxL77SddT64HUPjVG.jpg",
      "release_date": "2026-10-22",
      "softcore": false,
      "video": false,
      "vote_average": 7,
      "vote_count": 6
    },
    {
      "adult": false,
      "backdrop_path": "/wdjW11Tp4w9EfDBxbjyBJvDVHDA.jpg",
      "genre_ids": [16, 12, 14, 10751, 35],
      "id": 1538497,
      "title": "Hexed",
      "original_language": "en",
      "original_title": "Hexed",
      "overview": "An impulsive and unconventional teenage girl named Billie discovers secret magical abilities which, once unleashed, hurtle her into a spectacle-filled journey out of suburbia and into a vast witch realm called Hexe. Forced to team up with her cautious mother, Alice, they uncover family mysteries that could change the world of witches forever.",
      "popularity": 99.6886,
      "poster_path": "/yykeYKbDBM9eUMJUucaaDo2mi1p.jpg",
      "release_date": "2026-11-25",
      "softcore": false,
      "video": false,
      "vote_average": 6.486,
      "vote_count": 73
    },
    {
      "adult": false,
      "backdrop_path": "/jUZPTTNTlom7VaSesvAZpnL4IGe.jpg",
      "genre_ids": [27, 53],
      "id": 1496696,
      "title": "Breeder",
      "original_language": "en",
      "original_title": "Breeder",
      "overview": "An eccentric poodle breeder lures a broke college student to her remote ranch with a promise of research funding. But, as he soon learns, there’s a catch.",
      "popularity": 83.9612,
      "poster_path": "/alsb3UC17kxIcytLWvwkmL0STgU.jpg",
      "release_date": "2026-10-28",
      "softcore": false,
      "video": false,
      "vote_average": 7.075,
      "vote_count": 60
    },
    {
      "adult": false,
      "backdrop_path": "/vOByLZRhCIIItlSlCT7bYbI9MYL.jpg",
      "genre_ids": [18],
      "id": 1280115,
      "title": "Way of the Warrior Kid",
      "original_language": "en",
      "original_title": "Way of the Warrior Kid",
      "overview": "Jake is an injured Navy SEAL who becomes a mentor for his shy, struggling nephew Marc. Using the principles of his military training, Jake teaches Marc how to be a Warrior Kid as he enters high school.",
      "popularity": 98.3508,
      "poster_path": "/atI81xXKNVah7PJFBo3aXqQKtnG.jpg",
      "release_date": "2026-11-24",
      "softcore": false,
      "video": false,
      "vote_average": 7.991,
      "vote_count": 114
    }
  ]

    for(let movie of movieList) {
        document.getElementById("content-cards").innerHTML = 
        `<div class="movie-preview">
            <button class="poster-card">
                <!-- <div class="preview-poster" id="preview-poster" style="height: 80%; background-color: beige;">
                </div> -->
                <img class="preview-poster" src="${imageBaseURL + (movie.poster_path)}" alt="${movie.original_title}">
                <div class="preview-info" id="preview-info">
                    <span>${movie.original_title}</span>
                    <p>${movie.release_date.substring(0,4)}</p>
                </div>
            </button>
        </div>`;
    }
}