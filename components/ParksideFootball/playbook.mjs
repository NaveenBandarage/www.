// Keep stable play IDs for the simulation and diagram renderer. The third
// column describes the matchup, the fourth lists favorable opposing calls.
export const books = [
  [
    ["Slants", "Quick", "Inside vs man", [0, 7]],
    ["Go deep", "Deep", "Beat the press", [7, 3, 12]],
    ["QB sweep", "Run", "Outside vs blitz", [1, 3, 14]],
    ["Quick outs", "Quick", "Under deep zones", [2, 4]],
    ["Post", "Deep", "Split two safeties", [4, 6, 12]],
    ["Draw", "Run", "Inside vs zone", [2, 4, 6, 13]],
    ["Mesh", "Quick", "Cross vs man", [0, 7]],
    ["Hitches", "Quick", "Stop vs soft zone", [2, 4]],
    ["Corner", "Deep", "Attack sidelines", [3, 5]],
    ["Seams", "Deep", "Split wide zones", [2, 4]],
    ["Counter", "Run", "Cut back vs rush", [1, 6]],
    ["Stretch", "Run", "Outrun the box", [1, 3, 7, 14]],
    ["Stick", "Quick", "Sit under zone", [2, 4, 10, 13]],
    ["Sluggo", "Deep", "Fake a slant vs press", [3, 7, 10]],
    ["Power", "Run", "Follow the guard", [2, 4, 8, 9]],
    ["Flood", "Quick", "Overload one side", [2, 5, 11]],
    ["Wheel", "Deep", "Turn up the sideline", [0, 3, 11]],
    ["Jet sweep", "Run", "Hand off vs man", [0, 1, 7, 9]],
    ["Jet fake", "Motion", "Fake sweep, hit flat", [1, 5, 8, 14]],
    ["Switch", "Motion", "Trade lanes vs man", [0, 3, 7, 12]],
    ["Shovel", "Motion", "Slip inside the rush", [6, 8, 11, 14]],
  ],
  [
    ["Man cover", "Man", "Trail receivers", [3, 7]],
    ["Blitz", "Pressure", "Rush the QB", [1, 4, 8, 9]],
    ["Zone", "Zone", "Protect deep", [1, 4, 8, 19]],
    ["Robber", "Man", "Jump crossers", [0, 6, 15]],
    ["Two deep", "Zone", "Cap both sides", [1, 8, 13, 16]],
    ["QB spy", "Zone", "Track scrambles", [2, 5, 10, 14, 20]],
    ["Edge rush", "Pressure", "Crash one side", [1, 4, 9]],
    ["Press", "Man", "Disrupt quick cuts", [0, 3, 6, 7, 12]],
    ["Contain", "Pressure", "Seal both edges", [2, 10, 11, 17]],
    ["Bracket", "Man", "Double a receiver", [1, 4, 8, 13, 16]],
    ["Sticks", "Zone", "Guard the first down", [3, 7, 9, 15]],
    ["Slot blitz", "Pressure", "Send a corner", [1, 8, 9, 13]],
    ["Cloud", "Hybrid", "Trap one flat", [3, 7, 12, 15, 18]],
    ["Banjo", "Hybrid", "Trade crossers", [0, 6, 9, 19]],
    ["Twist", "Hybrid", "Cross two rushers", [1, 4, 13, 16]],
  ],
];
export const calls = books.map((book) => book.map(([name]) => String(name)));
export const sections = [
  ["Quick", "Deep", "Run", "Motion"],
  ["Man", "Zone", "Pressure", "Hybrid"],
];
export const groups = books.map((book, side) =>
  sections[side].map((label) =>
    book.flatMap((entry, id) => (entry[1] === label ? [id] : [])),
  ),
);
export const tightSplit = (play) =>
  [6, 8, 9, 12, 15, 16, 17, 18, 19, 20].includes(play);
export const directionalCoverage = (call) =>
  call === 9 || call === 11 || call === 12;
export const isRun = (play) => play === 20 || books[0][play][1] === "Run";
export const reversible = (play) =>
  [2, 4, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].includes(play);

// Relative weights follow the four playbook sections on each side.
export const teams = [
  {
    name: "Foxes",
    fakeChance: 0.16,
    style: "Balanced",
    scout: "Mix runs and passes. Rotate coverage and watch for the draw.",
    kit: "#ed392c",
    shade: "#a51b2f",
    trim: "#ffbc45",
    attack: [4, 3, 3, 2],
    defense: [4, 3, 3, 2],
    favorites: [0, 0],
  },
  {
    name: "Bolts",
    fakeChance: 0.22,
    style: "Vertical",
    scout:
      "Throw deep and blitz often. Protect deep and get the ball out early.",
    kit: "#853fe5",
    shade: "#411785",
    trim: "#ffe440",
    attack: [2, 7, 1, 2],
    defense: [2, 1, 7, 3],
    favorites: [1, 1],
  },
  {
    name: "Bulls",
    fakeChance: 0.18,
    style: "Power run",
    scout: "Pound the middle and press outside. Spy the QB and test them deep.",
    kit: "#db6017",
    shade: "#71300c",
    trim: "#fff1b7",
    attack: [2, 1, 7, 3],
    defense: [6, 1, 3, 2],
    favorites: [5, 7],
  },
  {
    name: "Owls",
    fakeChance: 0.1,
    style: "West Coast",
    scout:
      "Use quick passes and deep zones. Jump short routes and run underneath.",
    kit: "#008568",
    shade: "#064f49",
    trim: "#adff9b",
    attack: [7, 1, 2, 3],
    defense: [1, 8, 1, 4],
    favorites: [6, 4],
  },
  {
    name: "Sharks",
    fakeChance: 0.36,
    style: "Misdirection",
    scout:
      "Favor cutbacks and edge pressure. Seal the outside and attack the middle.",
    kit: "#384353",
    shade: "#191e30",
    trim: "#74faff",
    attack: [2, 3, 5, 5],
    defense: [2, 3, 5, 5],
    favorites: [10, 6],
  },
];

// The return team sees the formation, never the kicker's actual call.
export function specialPlays(defense, fieldGoal) {
  if (!defense)
    return [
      fieldGoal
        ? ["Field goal", "Kick", "Try for three"]
        : ["Punt", "Kick", "Pin them deep"],
      ["Fake pass", "Pass", "Slants vs rush"],
      ["Fake run", "Run", "Keep outside"],
    ];
  return [
    fieldGoal
      ? ["Edge rush", "Pressure", "Force a wide kick"]
      : ["Return", "Wall", "Set up blocks"],
    [fieldGoal ? "Inside rush" : "Rush", "Pressure", "Force a short kick"],
    ["Safe", "Cover", "Guard the fake"],
  ];
}
