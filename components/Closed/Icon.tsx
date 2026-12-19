const paths = {
  arrow: "M2 12h19m-7-7 7 7-7 7",
  share: "M5 11v10h14V11M12 15V2M7 7l5-5 5 5",
  globe:
    "M2 12a10 7 0 1 0 20 0 10 7 0 1 0-20 0M2 12h20M12 5v14M12 5a4 7 0 1 0 0 14 4 7 0 1 0 0-14",
  search: "M17 17l5 5M2 10.5a8.5 8.5 0 1 0 17 0 8.5 8.5 0 1 0-17 0",
  calendar:
    "M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 2v4m10-4v4M3 9h18M8 13h.3m3.7 0h.3m3.7 0h.3M8 17h.3m3.7 0h.3m3.7 0h.3",
  arch: "M3 20Q4 2 12 2Q20 2 21 20Z",
  orbit:
    "M19 11a7 7 0 1 1-7-7M16 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M10 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0",

  library: "M4 4v16m5-16v16m5-15 6 14",
  heart:
    "M12 20.5 3.5 12a5.5 5.5 0 0 1 7.8-7.8l.7.7.7-.7a5.5 5.5 0 1 1 7.8 7.8Z",
  menu: "M5 9h14M5 15h14",
  check: "m5 12 5 5L20 7",
  mute: "M3 9h4l5-4v14l-5-4H3zM16 10l5 5m-5 0 5-5",
  profile:
    "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2",
  plus: "M12 4v16M4 12h16",
  close: "m5 5 14 14M5 19 19 5",
  back: "m15 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  timer: "M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 1h4m-2 7v5l3 2",
  link: "M9 7H7a5 5 0 0 0 0 10h2m6 0h2a5 5 0 0 0 0-10h-2M8 12h8",
  trash: "M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
  speaker: "M3 9h4l5-4v14l-5-4H3zM16 9q2 3 0 6m3-9q4 6 0 12",
  pause: "M9 5v14m6-14v14",
  play: "M7 5v14l12-7Z",
  resize: "m8 8 4-4 4 4m-8 8 4 4 4-4",
};
export default function Icon({
  name,
  size = 19,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={name === "pause" ? 3 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
