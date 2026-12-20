export type BookStatus = "read" | "reading" | "want-to-read";

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  /** Site-hosted cover image, served directly from public/books. */
  coverSrc?: string;
  readYear?: number;
  /** Actual finish date (YYYY-MM-DD), when known. Used by the Seen calendar. */
  readDate?: string;
  year?: number;
  description?: string;
  genre?: string;
  status: BookStatus;
}

export const booksData: Book[] = [
  {
    id: "notes-on-being-a-man",
    title: "Notes on Being a Man",
    author: "Scott Galloway",
    isbn: "9781668084359",
    coverSrc: "/books/notes-on-being-a-man.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "shot-ready",
    title: "Shot Ready",
    author: "Stephen Curry",
    isbn: "9780593597293",
    coverSrc: "/books/shot-ready.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "go-higher",
    title: "Go Higher",
    author: "Big Sean",
    isbn: "9781668045732",
    coverSrc: "/books/go-higher.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "the-let-them-theory",
    title: "The Let Them Theory",
    author: "Mel Robbins",
    isbn: "9781401971366",
    coverSrc: "/books/the-let-them-theory.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "revenge-of-the-tipping-point",
    title: "Revenge of the Tipping Point",
    author: "Malcolm Gladwell",
    isbn: "9780316581509",
    coverSrc: "/books/revenge-of-the-tipping-point.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "money-for-couples",
    title: "Money for Couples",
    author: "Ramit Sethi",
    isbn: "9781523523689",
    coverSrc: "/books/money-for-couples.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "hey-yang-wheres-my-thousand-bucks",
    title: "Hey Yang, Where's My Thousand Bucks?: And Other True Stories of Staggering Depth",
    author: "Andrew Yang",
    isbn: "9781636142791",
    coverSrc: "/books/hey-yang-wheres-my-thousand-bucks.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "poor-charlies-almanack",
    title: "Poor Charlie's Almanack",
    author: "Charles T. Munger",
    isbn: "9781953953230",
    coverSrc: "/books/poor-charlies-almanack.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "crying-in-h-mart",
    title: "Crying in H Mart",
    author: "Michelle Zauner",
    isbn: "9780525657743",
    coverSrc: "/books/crying-in-h-mart.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "kitchen-confidential",
    title: "Kitchen Confidential",
    author: "Anthony Bourdain",
    isbn: "9780060899226",
    coverSrc: "/books/kitchen-confidential.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "what-i-talk-about-when-i-talk-about-running",
    title: "What I Talk About When I Talk About Running",
    author: "Haruki Murakami",
    isbn: "9780307389831",
    coverSrc: "/books/what-i-talk-about-when-i-talk-about-running.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "strangers-a-memoir-of-marriage",
    title: "Strangers: A Memoir of Marriage",
    author: "Belle Burden",
    isbn: "9780593733318",
    coverSrc: "/books/strangers-a-memoir-of-marriage.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "straight-shooter",
    title: "Straight Shooter: A Memoir of Second Chances and First Takes",
    author: "Stephen A. Smith",
    isbn: "9781982189501",
    coverSrc: "/books/straight-shooter.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "a-very-punchable-face",
    title: "A Very Punchable Face: A Memoir",
    author: "Colin Jost",
    isbn: "9781101906347",
    coverSrc: "/books/a-very-punchable-face.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "never-say-die",
    title: "Never Say Die: A Memoir",
    author: "Ke Huy Quan",
    isbn: "9781538776995",
    coverSrc: "/books/never-say-die.jpg",
    readYear: 2026,
    status: "read",
  },
  {
    id: "novelist-as-a-vocation",
    title: "Novelist as a Vocation",
    author: "Haruki Murakami",
    isbn: "9781101974537",
    coverSrc: "/books/novelist-as-a-vocation.jpg",
    status: "reading",
  },
  {
    id: "protocols",
    title: "Protocols: An Operating Manual for the Human Body",
    author: "Andrew Huberman",
    isbn: "9781668032145",
    coverSrc: "/books/protocols.jpg",
    status: "reading",
  },
  {
    id: "the-artists-way",
    title: "The Artist's Way: 30th Anniversary Edition",
    author: "Julia Cameron",
    isbn: "9780143129257",
    coverSrc: "/books/the-artists-way.jpg",
    status: "reading",
  },
  {
    id: "assholes-a-theory",
    title: "Assholes: A Theory",
    author: "Aaron James",
    isbn: "9780804171359",
    coverSrc: "/books/assholes-a-theory.jpg",
    status: "want-to-read",
  },
];
