// The first script of the page. It has the others fetched, says how much has come, and says so if they do not come.
const line = document.getElementById("doing"), retry = document.getElementById("retry");
let bytes = 0;
const watch = new PerformanceObserver((list) => {
  for (const { name, encodedBodySize } of list.getEntries()) if (/\.js(\?|$)/.test(name)) bytes += encodedBodySize;
  line.textContent = `Fetching the pencils, ${Math.round(bytes / 1024).toLocaleString("en-GB")} KB so far.`;
});
watch.observe({ type: "resource", buffered: true });
/** What went wrong, in words, if it is something that is known to. */
function sorry(error) {
  console.error(error);
  watch.disconnect();
  line.textContent = /WebGL/i.test(error?.message) ? "The bench is drawn with WebGL, and this browser wouldn't start it." : "Some of the pencils never came.";
  retry.hidden = false;
  retry.onclick = () => location.reload();
}
try {
  const main = await import("./main.js");
  watch.disconnect();
  await main.open();
} catch (error) { sorry(error); }
