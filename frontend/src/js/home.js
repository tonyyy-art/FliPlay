import { renderAuthSlots } from "./app.js";

const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const menuBtn = document.getElementById("menuBtn");
const closeBtn = document.getElementById("closeBtn");

function openMenu() {
  sidebar.classList.remove("-translate-x-full");
  overlay.classList.remove("hidden");
  document.body.classList.add("overflow-hidden");
}
function closeMenu() {
  sidebar.classList.add("-translate-x-full");
  overlay.classList.add("hidden");
  document.body.classList.remove("overflow-hidden");
}

menuBtn.addEventListener("click", openMenu);
closeBtn.addEventListener("click", closeMenu);
overlay.addEventListener("click", closeMenu);
document
  .querySelectorAll(".side-link")
  .forEach((l) => l.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});
window.addEventListener("resize", () => {
  if (window.innerWidth >= 768) closeMenu();
});

renderAuthSlots();
