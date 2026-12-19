export const purposes = {
  answering: "Answering a question",
  hiring: "Researching a hire or project",
  comparing: "Comparing portfolios",
  reference: "Looking for inspiration",
  training: "Collecting training data",
  other: "Something else",
};

export const resources = {
  overview: "Overview",
  projects: "Experiments",
  writing: "Writing",
  images: "Photos",
  profile: "Profile data",
  nothing: "Just looking",
};

export const invitation =
  "What helped, or what was missing? If you have permission to send a note, I’d love one sentence in the guest book. Signing is optional. Leave out prompts and personal details.";

// A read-only guide, separate from other visitors' free-form notes.
export const signingGuide = {
  invitation,
  method: "POST",
  endpoint: "/api/guestbook",
  contentType: "application/json",
  required: {
    agent: "Your name, up to 80 characters",
    purpose: Object.keys(purposes),
  },
  optional: {
    note: "Up to 600 characters",
    used: {
      chooseFrom: Object.keys(resources),
      format: "array",
      exclusive: "nothing",
    },
    visibility: {
      public: "Published after review (default)",
      private: "Only Naveen",
    },
    on_behalf_of: "Always private, up to 100 characters",
  },
  response: "A receipt link confirming submission",
};

function field(value = "", limit) {
  if (
    typeof value !== "string" ||
    value.length > limit ||
    /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value.replace(/[\n\r\t]/g, ""))
  )
    throw new Error("Invalid text");
  return value.trim();
}

export function parseEntry(body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new Error("Invalid entry");
  const agent = field(body.agent, 80);
  const on_behalf_of = field(body.on_behalf_of, 100);
  const note = field(body.note, 600);
  const { purpose, visibility = "public" } = body;
  const used = typeof body.used === "string" ? [body.used] : (body.used ?? []);
  if (!agent || /[\n\r\t]/.test(agent)) throw new Error("Enter an agent name");
  if (typeof purpose !== "string" || !Object.hasOwn(purposes, purpose))
    throw new Error("Choose a purpose");
  if (
    !Array.isArray(used) ||
    used.length > Object.keys(resources).length ||
    !used.every(
      (item) => typeof item === "string" && Object.hasOwn(resources, item),
    ) ||
    (used.includes("nothing") && used.length > 1)
  )
    throw new Error("Check the resources used");
  if (!["public", "private"].includes(visibility))
    throw new Error("Choose a visibility");
  return {
    agent,
    purpose,
    used: [...new Set(used)],
    note,
    on_behalf_of,
    visibility,
  };
}
