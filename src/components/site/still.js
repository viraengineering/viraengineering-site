import { useSyncExternalStore } from "react";

// Whether the visitor has asked their system for less motion.
//
// The server cannot know, and the page it sends is the moving one. While that
// page hydrates, this answers "no" as the server did, so that both render the
// same; the true answer follows before anything is painted. The stylesheet
// holds everything still from the first frame, from the same media query.

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(notify) {
  const query = window.matchMedia(QUERY);
  if (query.addEventListener) query.addEventListener("change", notify);
  else query.addListener(notify);
  return () => {
    if (query.removeEventListener) query.removeEventListener("change", notify);
    else query.removeListener(notify);
  };
}
const asked = () => window.matchMedia(QUERY).matches;
const onServer = () => false;

export function useStill() {
  return useSyncExternalStore(subscribe, asked, onServer);
}
