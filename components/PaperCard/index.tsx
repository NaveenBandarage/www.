import type { GalleryPhoto } from "../../data/gallery";

interface PaperCardProps {
  photo: GalleryPhoto;
}

export default function PaperCard({ photo }: PaperCardProps) {
  const details = [
    ["Location", photo.location],
    ["Camera", photo.camera],
    ["Focal length", photo.focalLength],
    ["Exposure", photo.exposure],
    ["ISO", photo.iso],
    [
      "Coordinates",
      photo.coordinates
        ? `${photo.locationApproximate ? "≈ " : ""}${photo.coordinates}`
        : undefined,
    ],
  ].filter(([, value]) => value);
  const palette = (photo.palette || []).filter((color) =>
    /^#[\da-f]{6}$/i.test(color),
  );

  if (!details.length && !photo.date && !palette.length) return null;

  return (
    <aside
      className="w-full text-sm text-neutral-800 dark:text-silver"
      aria-label="Photo details"
    >
      <dl className="space-y-3">
        {details.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3"
          >
            <dt className="text-neutral-500 dark:text-silver-dark">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {photo.settingsEstimated || photo.locationApproximate ? (
        <p className="mt-4 text-xs leading-relaxed text-neutral-500 dark:text-silver-dark">
          {[
            photo.settingsEstimated ? "Exposure and ISO estimated." : null,
            photo.locationApproximate
              ? "Location approximate, inferred from the photograph."
              : null,
          ]
            .filter(Boolean)
            .join(" ")}
        </p>
      ) : null}
      {photo.date ? (
        <p className="mt-6 text-neutral-500 dark:text-silver-dark">
          <time dateTime={photo.date}>
            {/^\d{4}-\d{2}-\d{2}$/.test(photo.date) &&
            !Number.isNaN(Date.parse(photo.date))
              ? new Intl.DateTimeFormat("en-US", {
                  weekday: "long",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  timeZone: "UTC",
                }).format(new Date(`${photo.date}T12:00:00Z`))
              : photo.date}
          </time>
        </p>
      ) : null}
      {palette.length ? (
        <div className="mt-6 flex gap-1.5" aria-label="Photo color palette">
          {palette.map((color, i) => (
            <span
              key={`${color}-${i}`}
              role="img"
              aria-label={color}
              className="h-5 w-5 rounded-sm ring-1 ring-inset ring-black/10 dark:ring-white/10"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      ) : null}
    </aside>
  );
}
