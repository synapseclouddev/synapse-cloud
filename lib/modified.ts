export async function modified(repository: string, path: string) {
  const token = process.env.GITHUB_TOKEN;

  try {
    const response = await fetch(`https://api.github.com/repos/synapseclouddev/${repository}/commits?per_page=1&path=${encodeURIComponent(path)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const [last] = (await response.json()) as { commit: { committer: { date: string } } }[];

    return last?.commit.committer.date;
  } catch {
    return undefined;
  }
}
