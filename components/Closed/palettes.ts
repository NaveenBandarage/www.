// Color samples from the shared Meditation Room wheel. Several sounds
// deliberately use the same palette. Alpha lets one sound show through another.
const ocean = {
  dark: "#050500ee, #050500ee, #060600ee, #060600ee, #020700e4, #000c07d8, #001017bd, #31381a92, #baad738e, #ece2a798, #d9d49491, #97a26c78, #4162615c, #2f4c5c40, #37506220, #3e596709, #8fafc100",
  light:
    "#050500ee, #060600ee, #020700e4, #001017bd, #58490074, #68600064, #00151553, #0017271e, #00182700",
};
const rain_bed = {
  dark: "#6d34408d, #91495a8c, #a4607089, #ad747d88, #b896868a, #75a29b87, #588f8c8a, #407b7e92, #2e667399, #1e556ba2, #104765ac, #0a3f649f, #073b637f, #04376256, #0a3b632a, #2554790a, #4e799400",
  light:
    "#39000d86, #4f001474, #15060055, #00353379, #003b4a97, #003958ae, #00355e80, #00325b2a, #00315000",
};
const fire = {
  dark: "#bd572bad, #b04c22b0, #a4451bb2, #6e2401c6, #4a1700d5, #2c0d00e4, #150700f0, #080300e4, #060400b7, #3733238a, #bda88b8a, #f5e1b88a, #f5e9b96c, #f5e9b948, #f5f5b925, #f5f5b90a, #f5f5b900",
  light:
    "#ac3400b2, #962e00b6, #4a1700d5, #150700f0, #060400b7, #10090051, #4033000e, #40400003, #20200000",
};
const purr_shu_clean = {
  dark: "#0d000bf6, #0b0009f5, #0a000aeb, #070007c3, #14140e92, #71926985, #a5dcbc94, #9fc6d392, #95a4cb8f, #898ec38c, #8585c089, #8b87c37a, #8d8ac460, #938dc740, #978fc821, #9b92cb09, #bfb6ed00",
  light:
    "#0d000bf6, #0a000aeb, #02020091, #00281247, #000f3453, #0000455b, #0300423d, #09004014, #09004000",
};
const birdcalls = {
  dark: "#374c4b85, #5c5b5966, #92916d84, #c4c3918d, #e7ddac98, #f2e9b59c, #f4ecb59d, #f5ecb79d, #f5efb89e, #bcf5f29e, #bcf5f29c, #f0eee84c, #bcf5f26c, #f0eee827, #f0eee814, #f0eee806, #f0eee800",
  light:
    "#0006067a, #0303005f, #1915003e, #9e8b004f, #5e550036, #00070725, #00070719, #00000008, #00000000",
};
const drone = {
  dark: "#010900fc, #020900fb, #030900fb, #020700e8, #050900d0, #0a0d00b4, #33311497, #b5ad718e, #eee7ae9a, #f2ecb49c, #ede7b198, #b0b0e485, #f0eee83b, #f5f5b948, #f5f5b925, #f5f5b90a, #f0eee800",
  light:
    "#010900fc, #030900fb, #050900d0, #1b1a0096, #786b0051, #312d003d, #00000019, #0d0d0004, #00000000",
};
const kalimba = {
  dark: "#030000ff, #010000fe, #000001fd, #000105fa, #00000bee, #170009dc, #390005c8, #5a0404ae, #7f453e8a, #c5bd908d, #eeedb299, #f5e8b98b, #f5deb96c, #f5f5b948, #f5f5b925, #f5f5b90a, #f5f5b900",
  light:
    "#030000ff, #000001fd, #00000bee, #390005c8, #42060080, #17170037, #4b2d000c, #55550003, #39390000",
};
const reef = {
  dark: "#e17f609a, #d066489d, #ab4229a3, #3f0902ac, #000814c2, #002231e0, #003242ee, #004f5ddf, #0e7a84cc, #51b0af9f, #96e0d694, #afede386, #bbf4e86c, #bcf5e748, #bcf5e525, #bcf5e60a, #bcf5e700",
  light:
    "#ca300095, #961c00a5, #000814c2, #003242ee, #00707bd0, #008c7e72, #00806a29, #00785c08, #00796100",
};
const crickets_clean = {
  dark: "#000612f9, #000713f9, #000813f9, #000916f7, #000b1cec, #000d23db, #000e2ac2, #0f091a99, #6c453b88, #bc8d728c, #b3866e89, #a67a6778, #976e605c, #8e655e3c, #976e661f, #a2787009, #e3b2a900",
  light:
    "#000612f9, #000813f9, #000b1cec, #000e2ac2, #2b08007e, #531c006d, #310c004a, #23050018, #20040000",
};
const bowls = {
  dark: "#bcc3f29e, #f5f5b99e, #f5ebb89e, #f5ecb79e, #f5eab69d, #f4ebb39d, #f4eab39d, #f4ebb59d, #f5edb79d, #f3e9b69d, #d5be9f90, #7b7a7752, #41413f4d, #2e2e2c37, #3535331b, #5c5b5907, #94938f00",
  light:
    "#000c5729, #705e0039, #bc9e0057, #d3b40069, #92800046, #07040044, #00000053, #0000001e, #00000000",
};
const thunder = {
  dark: "#000409f4, #00050af1, #00080aee, #000d0de9, #001411e0, #001c15d2, #002716bc, #12340d9a, #7e804092, #cabb7e91, #dfd19992, #cbc58b7e, #a5b17b5e, #75a1783d, #89b88720, #a1ce9809, #c0eeb300",
  light:
    "#000409f4, #00080aee, #001411e0, #002716bc, #4042008b, #745d0062, #202a0042, #00150013, #051c0000",
};
const brown = {
  dark: "#b7cbed9c, #aec4e397, #8ea2be8c, #1a212f8f, #00040ac5, #000308db, #000308df, #00040cbe, #08101b9b, #57647a84, #a2b9d591, #b5caea87, #bcc8f26c, #bccef248, #bcbbf225, #bcd8f20a, #bcbbf200",
  light:
    "#000e2636, #000c1e54, #00040ac5, #000308df, #0007129b, #000b1946, #00061a1b, #00001705, #00001400",
};
const chimes = {
  dark: "#d5bc6f9b, #c5aa599e, #a38736a7, #494001c2, #1c2700da, #0d1c00e4, #091700ea, #0b2600d0, #0f3b00b5, #47793291, #a0ce878d, #bce3a282, #cff1b46a, #d4f5b948, #d7f5b925, #d9f5b90a, #d5f5b900",
  light:
    "#a37b0095, #816000aa, #1c2700da, #091700ea, #0f3b00b5, #21640062, #2963002a, #2f650009, #2e680000",
};
const beat = {
  dark: "#210004f5, #260004f3, #2b0005f1, #370006ec, #4b0007e3, #61000ad5, #7d030fbc, #a92e369d, #d77b778e, #f0b5a998, #f5c8b89c, #f2beb488, #e7aca967, #dca3af43, #e7aeba23, #f0b6c50a, #f5bbc700",
  light:
    "#210004f5, #2b0005f1, #4b0007e3, #7b000cbd, #9f040072, #b3280038, #4800002e, #30000c0f, #33000d00",
};
const deep_water = {
  dark: "#00040dfd, #000813fc, #000b19fb, #001425f8, #001c31f5, #002a41ee, #003e57e4, #035166cb, #2e858fa9, #71c0be94, #9fe1d893, #a1e0de83, #a3d8e066, #a7d3e344, #afdae923, #b5dded0a, #bce5f200",
  light:
    "#00040dfd, #000b19fb, #001c31f5, #003e57e4, #00636fac, #00756861, #0056673d, #004c6a12, #00506e00",
};
const whales = {
  dark: "#000b05f8, #000d06f6, #001208f5, #00150bef, #001d0fe7, #002516db, #00311eca, #054329af, #42875e8e, #87c88f8d, #c7edae97, #a5e1a382, #96d1b162, #8cc7be41, #9bd6ca22, #a8e2d80a, #baf3e500",
  light:
    "#000b05f8, #001208f5, #001d0fe7, #00311eca, #004c2086, #286f0046, #0046233b, #00443814, #00463800",
};
const bubbles = {
  dark: "#a4dae496, #abe1e898, #b3e8ed9b, #bbeff29e, #bcf5f29e, #bcf5f29e, #bceef29e, #a8dee697, #65a9b994, #2e7b91a6, #125f79b6, #226b8395, #4d8da267, #7cb3c441, #98cad822, #acd9e70a, #bae6f100",
  light:
    "#006a8060, #00768652, #007c7c29, #00768438, #005f7789, #00506cb9, #004f6b63, #00516b17, #00516a00",
};
const sonar = {
  dark: "#000521f5, #000827f5, #00092af4, #001034f2, #001d47ed, #002d5de6, #02507fd8, #3394b1b4, #97e7e39a, #bbf5ea9e, #bcf5ee9c, #b5e8ee88, #a1cae065, #9cbedb43, #a6c5e323, #aecce80a, #bbd6f200",
  light:
    "#000521f5, #00092af4, #001d47ed, #004f7ed9, #00b1ab89, #009e923e, #0047713d, #00356a13, #00306500",
};
const waterfall = {
  dark: "#0d2040a0, #1d335496, #37506e8d, #5c749288, #8ea7c58d, #b6ceed9b, #bcd7f29e, #e1f5b99e, #b8f0c89c, #a7dcc794, #8bbcba8a, #719d9c76, #5c85865c, #4e75793d, #5c84881f, #729aa009, #a0cbd400",
  light:
    "#001333a0, #00193786, #001a3959, #0024491c, #000f0532, #00181855, #001c1e4c, #001e221a, #001b2200",
};
const leaves = {
  dark: "#071400f8, #091800f7, #0c1c00f6, #132800f1, #1a3500eb, #284b00db, #3b6802c9, #70962fa3, #bbd17d93, #e0edab99, #eaf3b69b, #deedae87, #d1e2a266, #c3d89a42, #cde3a623, #d6ecaf0a, #e0f4b800",
  light:
    "#071400f8, #0c1c00f6, #1a3500eb, #3a6700c9, #6186007c, #778f0048, #415c0039, #2f4d0012, #34530000",
};
const woodpecker = {
  dark: "#130700f7, #160800f6, #190a00f5, #210e00f1, #2e1400ea, #3c1c00dd, #512900c7, #7a511ba8, #bf9e6692, #e9d3a297, #f5e4b79c, #efdcaf87, #e1cea165, #d2c29541, #e0cda322, #ebd8ae0a, #f5e1b800",
  light:
    "#130700f7, #190a00f5, #2e1400ea, #512900c7, #7c4d0084, #946b0042, #563d0039, #402c0012, #402b0000",
};
const typing = {
  dark: "#00040aed, #00050cea, #00070ee7, #000811df, #000b17d2, #000d1dbf, #081b2ca2, #3b536a8a, #88a4bd8b, #b4d2ea9a, #bcdbf29c, #b8d7ee89, #aac8df66, #9cbacf42, #aaccde23, #b4d0e90a, #bcdef200",
  light:
    "#00040aed, #00070ee7, #000b17d2, #001324a2, #0019305b, #001f3829, #0013222e, #00131e10, #00131f00",
};
const office = {
  dark: "#050400c8, #070500c4, #070500c0, #0c0900a6, #3734208d, #8b7f6085, #dbcda093, #f4e4b79d, #f5e0b99e, #f5e3b99e, #f5e6b99c, #f4e4b88a, #eedab26a, #e1d5a844, #eadcaf23, #f2e3b60a, #f5e0b900",
  light:
    "#050400c8, #070500c0, #0f0d0089, #2c22004b, #4e320024, #33260028, #1b120026, #1611000e, #140d0000",
};
const coffee = {
  dark: "#1c0b00ef, #210d00ec, #260e00e9, #351500df, #451d00d4, #582601bf, #8b5427a1, #c4966b91, #edcea998, #f5dbb99e, #f5dcb99c, #f5ddb98b, #f3d7b66b, #edd2b146, #f3d7b624, #f5dab80a, #f5dbb900",
  light:
    "#1c0b00ef, #260e00e9, #451d00d4, #6e3200a2, #914d0056, #91530024, #4d290026, #3d21000c, #44260000",
};

export const sounds = {
  ocean: ["Ocean", ocean],
  "rain-bed": ["Soft rain", rain_bed],
  fire: ["Fireplace", fire],
  "purr-shu-clean": ["Purring cat", purr_shu_clean],
  birdcalls: ["Birdsong", birdcalls],
  drone: ["Low drone", drone],
  kalimba: ["Kalimba", kalimba],
  reef: ["Coral reef", reef],
  "crickets-clean": ["Crickets", crickets_clean],
  bowls: ["Singing bowl", bowls],
  thunder: ["Far thunder", thunder],
  brown: ["Brown noise", brown],
  chimes: ["Chimes", chimes],
  beat: ["Heartbeat", beat],
  drops: ["Water drops", crickets_clean],
  "deep-water": ["Deep water", deep_water],
  waves: ["Surface waves", ocean],
  whales: ["Whale song", whales],
  bubbles: ["Bubbles", bubbles],
  sonar: ["Sonar", sonar],
  "dawn-chorus": ["Dawn chorus", chimes],
  stream: ["Stream", bubbles],
  waterfall: ["Waterfall", waterfall],
  leaves: ["Rustling leaves", leaves],
  frogs: ["Frogs", whales],
  cicadas: ["Cicadas", bowls],
  owl: ["Owl", kalimba],
  woodpecker: ["Woodpecker", woodpecker],
  typing: ["Typing", typing],
  office: ["Office murmur", office],
  pages: ["Turning pages", birdcalls],
  pen: ["Pen on paper", kalimba],
  ticks: ["Wall clock", fire],
  printer: ["Printer", brown],
  coffee: ["Coffee machine", coffee],
  "aircon-vent": ["Air conditioner", waterfall],
  "window-rain": ["Rain on the window", rain_bed],
  cafe: ["Café", bowls],
  train: ["Night train", crickets_clean],
} as const;
