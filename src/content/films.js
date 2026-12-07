// The six animations of Aplant at work, as the site shows them (components/site/Film.jsx).
//
//  `title`    the headline of the section that shows it.
//  `text`     what it shows, beside the headline.
//  `seconds`  its length. It loops, and plays once when the visitor has asked for less motion.
// The poster and the two video files are in content/media.json under `film-<name>` (scripts/film-media.js).

export const films = {
  "lane-closure": {
    title: ["Lane closure"],
    text: "A car stops in the left lane and a camera raises the alarm. The operator runs a plan from the nearest signal: the signs close the lane and slow the traffic behind it.",
    seconds: 18,
  },
  "follow-one-event": {
    title: ["Follow one event"],
    text: "A camera reports an incident. The reading rises into Aplant, which raises the alarm, and the response plan sends its commands back down to the fans and the lane signals.",
    seconds: 16.6,
  },
  "where-it-is": {
    title: ["Where it is"],
    text: "The map in the Ops UI. Closer in, every camera, lane signal and message sign appears where it stands, and a stopped vehicle is marked on the road.",
    seconds: 17,
  },
  "know-first-then-ask": {
    title: ["Know first, then ask"],
    text: "Carbon monoxide stays over its limit and the alarm reaches the shift lead. Then the operator asks the assistant, which answers from the alarm history and the sensor's trend.",
    seconds: 18,
  },
  "rehearse-the-bad-day": {
    title: ["Fire in the southbound bore"],
    text: "A fire drill in the simulator. The trainee's actions are timed against what was expected, and the report scores each one against a pass mark.",
    seconds: 17.5,
  },
  "eyes-on-the-road": {
    title: ["Eyes on the road"],
    text: "A tunnel camera in the video analytics module. It boxes the vehicles and a bicycle, counts the traffic in each lane and raises a stopped-vehicle event.",
    seconds: 18,
  },
};

/** The words around every animation. */
export const filmPage = {
  note: "Animation of Aplant at work, drawn from its real interface.",
  play: "Play the animation",
  pause: "Pause the animation",
  loading: "Loading",
  retry: "Try again",
};
