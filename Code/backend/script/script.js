// setting user DP
let DP = ["../assets/no_dp.png", "../assets/userDP.png"];
let loggedIn = false;
function dpLoad() {
    if(loggedIn) {
        document.getElementById("userDP").innerHTML = 
        `<img src="${DP[1]}">`;
    }
}
dpLoad();