import type { Read } from "./plan";

const files = new Map<string, Promise<string | null>>();

async function load(url: string) {
  const response = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} for ${url}`);
  }

  return response.text();
}

const escape = (path: string) => path.split("/").map(encodeURIComponent).join("/");

export const readGithub: Read = (repository, ref, path) => {
  const url = `https://raw.githubusercontent.com/${repository}/${escape(ref)}/${escape(path)}`;
  const found = files.get(url);

  if (found) {
    return found;
  }

  const file = load(url);

  files.set(url, file);
  file.catch(() => files.delete(url));

  return file;
};

export const forget = () => files.clear();
