// Projects: the Projects page, its JSON-LD (SoftwareSourceCode) and llms.txt
// all read from this list.

export type Project = {
  name: string;
  summary: string;
  /** Source repository. */
  url: string;
  tags: string[];
  status?: string;
  /** Main language, for JSON-LD `programmingLanguage`. */
  language?: string;
  /** License URL, for JSON-LD `license`. */
  license?: string;
  /** Optional link to the blog series or post that covers the project. */
  writeup?: { label: string; url: string };
};

export const projects: Project[] = [
  {
    name: "Sluice",
    summary:
      "An open-source (Apache-2.0), self-hosted customer data and segmentation engine, rebuilt in TypeScript and built in the open with an AI software factory.",
    url: "https://github.com/parhampb/sluice",
    tags: ["TypeScript", "Event sourcing", "Apache-2.0"],
    status: "In progress",
    language: "TypeScript",
    license: "https://www.apache.org/licenses/LICENSE-2.0",
    writeup: {
      label: "Read the Building Sluice series",
      url: "/series/building-sluice/",
    },
  },
];
