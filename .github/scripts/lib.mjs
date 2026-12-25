// Small helpers for the agent-loop scripts (no dependencies, Node 22 fetch).

const API = 'https://api.github.com';
export const REPO = process.env.GITHUB_REPOSITORY;
export const REVIEWER_LOGIN = 'github-actions[bot]';

export async function gh(path, { method = 'GET', body, token = process.env.GH_TOKEN } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

export async function ghAll(path) {
  const items = [];
  for (let page = 1; ; page++) {
    const sep = path.includes('?') ? '&' : '?';
    const batch = await gh(`${path}${sep}per_page=100&page=${page}`);
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

export async function graphql(query, variables, token = process.env.GH_TOKEN) {
  const res = await fetch(`${API}/graphql`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

// The issue this PR closes ("Closes #12" in the PR description), with its type and labels.
export async function linkedIssue(prNumber) {
  const [owner, name] = REPO.split('/');
  const data = await graphql(
    `query($owner: String!, $name: String!, $n: Int!) {
      repository(owner: $owner, name: $name) {
        pullRequest(number: $n) { closingIssuesReferences(first: 1) { nodes { number } } }
      }
    }`,
    { owner, name, n: prNumber },
  );
  const node = data.repository.pullRequest.closingIssuesReferences.nodes[0];
  if (!node) return null;
  const issue = await gh(`/repos/${REPO}/issues/${node.number}`);
  return {
    number: issue.number,
    title: issue.title,
    body: issue.body ?? '',
    type: issue.type?.name ?? null,
    labels: issue.labels.map((l) => l.name),
  };
}

export async function addLabel(issueNumber, label) {
  await gh(`/repos/${REPO}/issues/${issueNumber}/labels`, { method: 'POST', body: { labels: [label] } });
}
