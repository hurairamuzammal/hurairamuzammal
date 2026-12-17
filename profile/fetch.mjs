import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_PATH = path.join(DATA_DIR, 'github.json');

const QUERY = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN found - skipping live fetch (renderer will use sample data).');
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'hurairamuzammal-profile-cards'
    },
    body: JSON.stringify({ query: QUERY, variables: { login: config.username } })
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const u = json.data.user;
  const cc = u.contributionsCollection;
  const repos = u.repositories.nodes || [];

  let stars = 0;
  const langBytes = new Map();
  for (const r of repos) {
    stars += r.stargazerCount || 0;
    for (const edge of r.languages?.edges || []) {
      const name = edge.node?.name;
      if (!name) continue;
      langBytes.set(name, (langBytes.get(name) || 0) + (edge.size || 0));
    }
  }

  const totalBytes = [...langBytes.values()].reduce((a, b) => a + b, 0) || 1;
  const languages = [...langBytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, size]) => ({ name, pct: Math.round((size / totalBytes) * 100) }));

  // Normalize percentages to sum to 100
  const pctSum = languages.reduce((a, b) => a + b.pct, 0);
  if (languages.length > 0 && pctSum !== 100) {
    languages[0].pct += 100 - pctSum;
  }

  const days = [];
  for (const week of cc.contributionCalendar.weeks || []) {
    for (const d of week.contributionDays || []) {
      days.push({
        date: d.date,
        count: d.contributionCount,
        level:
          d.contributionLevel === 'FOURTH_QUARTILE'
            ? 4
            : d.contributionLevel === 'THIRD_QUARTILE'
              ? 3
              : d.contributionLevel === 'SECOND_QUARTILE'
                ? 2
                : d.contributionLevel === 'FIRST_QUARTILE'
                  ? 1
                  : 0
      });
    }
  }

  // Compute longest & current streaks
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let run = 0;
  let runStart = '';
  for (const d of days) {
    if (d.count > 0) {
      if (run === 0) runStart = d.date;
      run += 1;
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
    } else {
      run = 0;
    }
  }

  // Current streak (allow today to be 0 if yesterday was active)
  let current = 0;
  let currentStart = '';
  let currentEnd = '';
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.count > 0) {
      if (current === 0) currentEnd = d.date;
      currentStart = d.date;
      current += 1;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  const output = {
    fetchedAt: new Date().toISOString(),
    isSample: false,
    stats: {
      commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
      prs: cc.totalPullRequestContributions || 0,
      issues: cc.totalIssueContributions || 0,
      stars,
      repos: u.repositories.totalCount || 0,
      followers: u.followers?.totalCount || 0
    },
    languages,
    calendar: {
      totalContributions: cc.contributionCalendar.totalContributions || 0,
      days,
      longestStreak: { days: longest, start: longestStart, end: longestEnd },
      currentStreak: { days: current, start: currentStart, end: currentEnd }
    }
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Saved live GitHub data for @${config.username} (${output.calendar.totalContributions} contributions).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
