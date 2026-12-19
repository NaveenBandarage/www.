// Each resident has a place to work, a visual cue and a different story after
// the local token is collected. Distances are in metres from the intersection.
export const residents = [
  {
    name: "Frankie",
    role: "dj",
    color: "#af4232",
    toward: 1,
    at: 9.5,
    side: 2.27,
    height: 1.04,
    hello:
      "Hear that squeal? That’s the F train taking the curve. I put it on the B-side.",
    hint: "Someone left a token in the street just past my decks. Careful of the cab!",
    found:
      "You found it! Hold it by the edge and tap it with your nail. That’s my hi-hat.",
    again:
      "Every Friday I set up here. The guy at the deli lets me run a cord through his window.",
  },
  {
    name: "Nina",
    role: "photo",
    color: "#435998",
    toward: 0,
    at: 2.3,
    side: 2.24,
    height: 0.98,
    hello:
      "I’ve been taking the same picture on Fifth every day for a year. Same corner, same time.",
    hint: "See that flicker in the middle of the crossing? A gold token. It keeps showing up in my prints.",
    found:
      "You got the token! Tomorrow’s the first shot without it. I’ll have to start a new roll.",
    again:
      "It’s the little things I look for. A new haircut on the doorman. A pigeon in midair.",
  },
  {
    name: "Ellis",
    role: "birder",
    color: "#366b48",
    toward: 5,
    at: 2.15,
    side: -2.4,
    height: 1.07,
    hello:
      "Psst. That pigeon with the white tail? She’s been following me since breakfast.",
    hint: "She dropped something shiny right where the four paths meet. Go have a look.",
    found:
      "A subway token, huh? I thought for sure she’d stolen the button off my coat.",
    again:
      "There she goes again. I swear she knows which pocket I keep the crumbs in.",
  },
  {
    name: "Lou",
    role: "sweets",
    color: "#aa3655",
    toward: 1,
    at: 2.1,
    side: 2.3,
    height: 0.94,
    hello:
      "Pink’s strawberry. Blue’s blue. Nobody ever asks what’s in the blue one.",
    hint: "I take cash, kid. That gold token out in the intersection’s all yours.",
    found:
      "Nice find! My first summer out here, I’d trade two sticks of cotton candy for a ride home.",
    again:
      "My trick on a windy day? Spin the sugar faster than the breeze can steal it.",
  },
  {
    name: "Mei",
    role: "flowers",
    color: "#a24356",
    toward: 0,
    at: 2.48,
    side: -2.14,
    height: 0.99,
    hello:
      "The restaurant upstairs orders fresh lilies every morning. Today they asked for one extra.",
    hint: "I dropped my fare in the middle of Mott. If you spot a gold token, keep it for luck.",
    found:
      "A lucky token! You know what? That extra lily was for me. It’s my birthday.",
    again:
      "The delivery guy sings all the way up the stairs. That’s how I know the lilies made it.",
  },
  {
    name: "Sol",
    role: "artist",
    color: "#315f88",
    toward: 0,
    at: 2.42,
    side: 2.32,
    height: 1.01,
    hello:
      "Stand still a second. I need someone in the foreground to get the scale of the train right.",
    hint: "See that speck of yellow in the center of the crossing? That’s a token. I painted it first.",
    found:
      "The token looks better in your hand. Here, let me fix the painting.",
    again:
      "Every time a train goes by I get about three seconds to paint the windows.",
  },
] as const;

export type Resident = (typeof residents)[number];
export type Role = Resident["role"];

export function conversation(
  person: Resident,
  collected: boolean,
  visited: boolean,
) {
  if (visited) return [person.again, collected ? person.found : person.hint];
  return [person.hello, collected ? person.found : person.hint];
}

// Follow a visitor with the eyes first. Directly behind, let the hips take
// the whole turn so crossing the -π/π seam does not reverse the gaze.
export function followVisitor(
  current: number,
  direction: number,
  attention: number,
  dt: number,
  reduced: boolean,
) {
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const desired = attention * (direction - 0.45 * Math.sin(direction));
  const delta = wrap(desired - current) * (1 - Math.exp(-dt * 7.5));
  const step = Math.max(-dt * 5.3, Math.min(dt * 5.3, delta));
  const hips = reduced ? desired : wrap(current + step);
  const gaze =
    Math.max(-0.68, Math.min(0.68, wrap(direction - hips))) * attention;
  return { hips, gaze };
}
