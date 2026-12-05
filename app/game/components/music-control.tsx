import { useString } from "~/game/lib/strings";
import { PiMusicNotesBold, PiMusicNotesMinusBold } from "react-icons/pi";
import { Button } from "~/components/ui/button";
import { Slider } from "~/components/ui/slider";
import { cn } from "~/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { isTitleVersion, type TitleVersion } from "~/game/lib/arena-music";

/** Theme music mute button and volume slider, separate from the sound effects control. */
export function MusicControl({
  volume,
  muted,
  onVolume,
  onToggle,
  className,
  titleVersion,
  onTitleVersion,
}: {
  volume: number;
  muted: boolean;
  onVolume: (v: number) => void;
  onToggle: () => void;
  className?: string;
  titleVersion?: TitleVersion;
  onTitleVersion?: (version: TitleVersion) => void;
}) {
  const groupAria = useString("arena.controls.musicAria");
  const muteAria = useString(muted ? "arena.controls.musicUnmute" : "arena.controls.musicMute");
  const volumeAria = useString("arena.controls.musicVolume");
  const off = muted || volume === 0;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)} role="group" aria-label={groupAria}>
      {titleVersion && onTitleVersion && (
        <Select value={titleVersion} onValueChange={(value) => {
          if (isTitleVersion(value)) onTitleVersion(value);
        }}>
          <SelectTrigger aria-label="Title theme version" className="h-8 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="original">Original</SelectItem>
            <SelectItem value="violin">Violin remix</SelectItem>
            <SelectItem value="piano">Piano remix</SelectItem>
            <SelectItem value="guitar">Guitar remix</SelectItem>
            <SelectItem value="mix">4-way mix</SelectItem>
          </SelectContent>
        </Select>
      )}
      <Button size="sm" variant={muted ? "secondary" : "outline"} onClick={onToggle} aria-label={muteAria} aria-pressed={muted}>
        {off ? <PiMusicNotesMinusBold className="size-5" /> : <PiMusicNotesBold className="size-5" />}
      </Button>
      <Slider
        className="w-28"
        min={0}
        max={100}
        step={5}
        value={[muted ? 0 : volume]}
        onValueChange={(v) => onVolume(v[0] ?? 0)}
        aria-label={volumeAria}
      />
    </div>
  );
}
