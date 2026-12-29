/** iOS lays the keyboard over the page. Sheets at the bottom need its height to stay visible. */
export function watchKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  const update = () => {
    const covered = view.scale > 1.01 ? 0 : window.innerHeight - view.height - view.offsetTop;
    document.documentElement.style.setProperty("--keyboard", `${covered > 80 ? Math.round(covered) : 0}px`);
  };
  view.addEventListener("resize", update);
  view.addEventListener("scroll", update);
}
