const localPort = "http://localhost:5000/";

export async function getPopularMovies() {

    const response = await fetch(
        localPort + "movies/popular"
    );

    if(!response.ok) {
        throw new Error("Error in extracting movies");
    }
    const data = await response.json();

    console.log(data.results);

    return data.results;
}