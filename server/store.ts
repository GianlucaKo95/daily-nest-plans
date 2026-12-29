import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export interface BringAccess { email: string; password: string; listUuid: string }

export interface AppleAccess {
  user: string;
  password: string;
  /** Calendar for new events. */
  target?: string;
  /** Settings per calendar address. Missing means visible and for nobody in particular. */
  calendars: Record<string, { people?: string[]; hidden?: boolean; birthdays?: boolean }>;
}

/** Who an Apple event is for. Kept here, so it also works in calendars that are read-only and never bothers iCloud. */
export type Assignments = Record<string, { people?: string[]; isPrivate?: boolean; birthYear?: number }>;

export interface Connections { bring?: BringAccess; apple?: AppleAccess; assigned?: Assignments }

/** Logins per family. They stay in one file on this machine and never go to the browser or to Supabase. */
export class Store {
  private data: Record<string, Connections> = {};
  private writing: Promise<void> = Promise.resolve();

  constructor(private readonly file: string) {}

  async load() {
    try {
      this.data = JSON.parse(await readFile(this.file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  }

  get(familyId: string): Connections {
    return Object.hasOwn(this.data, familyId) ? this.data[familyId] : {};
  }

  set(familyId: string, patch: Partial<Connections>): Promise<void> {
    this.data = { ...this.data, [familyId]: { ...this.get(familyId), ...patch } };
    const save = async () => {
      await mkdir(dirname(this.file), { recursive: true });
      const temp = `${this.file}.tmp`;
      await writeFile(temp, JSON.stringify(this.data, null, 2), { mode: 0o600 });
      await rename(temp, this.file);
    };
    this.writing = this.writing.then(save, save);
    return this.writing;
  }
}
