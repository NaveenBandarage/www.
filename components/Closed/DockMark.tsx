import Wordmark from "./Wordmark";

// Rounded silhouettes drawn on the same square as the Pebble home key.
const shapes = {
  room: "M1 16Q1 10 3.6 10T6.2 16T3.6 22T1 16 M7.3 16Q7.3 4 10 4T12.7 16T10 28T7.3 16 M13.6 16Q13.6 8 16.2 8T18.8 16T16.2 24T13.6 16 M19.7 16Q19.7 2 22.4 2T25.1 16T22.4 30T19.7 16 M26 16Q26 10 28.5 10T31 16T28.5 22T26 16",
  library:
    "M2 7Q2 4 5.5 4T9 7V25Q9 28 5.5 28T2 25Z M11 6Q11 3 14.3 3T17.6 6V25Q17.6 28 14.3 28T11 25Z M19.2 10Q18.3 7 22 6T26.5 8L31 24Q32 27 28.4 28T24 26Z",
  timer:
    "M4 6Q4 2 16 2T28 6C28 13 21 14 21 16S28 19 28 26Q28 30 16 30T4 26C4 19 11 18 11 16S4 13 4 6Z M10 8C10 10 14 14 16 14S22 10 22 8C22 7 10 7 10 8Z M10 25C10 24 14 21 16 21S22 24 22 25C22 26 10 26 10 25Z",
  journal:
    "M1 7C1 3 10 3 14 7Q15 8 15 10V27Q15 29 13 28Q9 25 4 25Q1 25 1 22Z M31 7C31 3 22 3 18 7Q17 8 17 10V27Q17 29 19 28Q23 25 28 25Q31 25 31 22Z",
  flower:
    "M16 6C20 -4 29 2 25 10C35 10 33 21 26 20C32 28 22 34 16 25C10 34 0 28 6 20C-1 21 -3 10 7 10C3 2 12 -4 16 6Z M12 15.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z",
};

export default function DockMark({
  name,
}: {
  name: keyof typeof shapes | "today";
}) {
  if (name === "today") return <Wordmark symbol />;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="currentColor"
      fillRule="evenodd"
    >
      <path d={shapes[name]} />
    </svg>
  );
}
