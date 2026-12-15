const strip = document.querySelector(".gallery");
const links = [...strip.querySelectorAll("a")];
const controls = document.querySelector(".gallery-buttons");
const [back, forward] = controls.querySelectorAll("button");

function updateControls() {
  back.disabled = strip.scrollLeft < 1;
  forward.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
}

controls.hidden = false;
back.onclick = () => strip.scrollBy(-strip.clientWidth, 0);
forward.onclick = () => strip.scrollBy(strip.clientWidth, 0);
strip.addEventListener("scroll", updateControls);
window.addEventListener("resize", updateControls);
updateControls();

// Keep ordinary full-resolution links as the fallback for older browsers.
const viewer = document.querySelector(".viewer");
if (viewer.showModal) {
  const [previous, next] = viewer.querySelectorAll(".viewer-bar button");
  const title = viewer.querySelector("p");
  const position = document.createElement("span");
  let current;

  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    viewer.querySelector("a").href = link.href;
    viewer.querySelector("img").src = link.href;
    position.textContent = `${current + 1} / ${links.length}`;
    title.replaceChildren(link.textContent.trim() + " ", position);
  }

  links.forEach((link, index) => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
      viewer.showModal();
    });
  });
  previous.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
}
