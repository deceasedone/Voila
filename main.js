// main.js (module)
import { Buddy } from "./Buddy.js";

let buddies = [];
let counter = 0;

const summonBtn = document.getElementById("summonBtn");
summonBtn?.addEventListener("click", () => {
  counter++;
  const newBuddy = new Buddy({
    id: "buddy-" + counter,
    startX: Math.random() * (window.innerWidth - 80),
    startY: -120,
    placeholder: String(counter), // pass placeholder number
  });
  buddies.push(newBuddy);
});

// Expose for testing
window.__buddies = () => buddies;
