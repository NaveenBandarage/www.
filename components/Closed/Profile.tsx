import { useState } from "react";
import { keys } from "./rooms";
import sheet from "./presets.module.css";

export interface Listener {
  name: string;
  interest: string;
}

export function readListener(): Listener {
  try {
    const value = JSON.parse(localStorage.getItem(keys.listener));
    return {
      name: typeof value?.name === "string" ? value.name.slice(0, 32) : "",
      interest:
        typeof value?.interest === "string" ? value.interest.slice(0, 64) : "",
    };
  } catch {
    return { name: "", interest: "" };
  }
}

interface ProfileProps {
  light: boolean;
  toggleLight: () => void;
  listener: Listener;
  listens: number;
  onSave: (value: Listener) => void;
  onMine: () => void;
}

export default function Profile({
  light,
  toggleLight,
  listener,
  listens,
  onSave,
  onMine,
}: ProfileProps) {
  const [error, setError] = useState(false);
  return (
    <form
      className={sheet.listener}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const value = {
          name: String(data.get("name")).trim(),
          interest: String(data.get("interest")).trim(),
        };
        try {
          localStorage.setItem(keys.listener, JSON.stringify(value));
          onSave(value);
        } catch {
          setError(true);
        }
      }}
    >
      <div>
        <button type="button" onClick={onMine}>
          <span>
            {listens} {listens === 1 ? "listen" : "listens"} on this device
          </span>
          My presets
        </button>
        <label>
          <span>My name</span>
          <input
            name="name"
            defaultValue={listener.name}
            placeholder="Your name"
            autoComplete="off"
            maxLength={32}
          />
        </label>
        <label>
          <span>I love…</span>
          <input
            name="interest"
            defaultValue={listener.interest}
            placeholder="The ocean"
            autoComplete="off"
            maxLength={64}
          />
        </label>
      </div>
      <button type="button" className={sheet.theme} onClick={toggleLight}>
        {light ? "Switch to dark room" : "Switch to light room"}
      </button>
      {error && <p role="alert">Unable to save. Check browser storage.</p>}
      <button type="submit">Save me</button>
    </form>
  );
}
