import { uid, type Campaign } from './model';
import { parseArchive } from './storage';

export function startCrewFromPack(raw: string, name: string): Campaign {
  const archive = parseArchive(raw);
  const copy = archive.campaigns.find(c => c.id === archive.selected)!;
  copy.id = uid();
  copy.name = name;
  for (const map of copy.maps) {
    map.journey = null;
    map.location = null;
    map.schedules = [];
    map.log = [];
  }
  return copy;
}
