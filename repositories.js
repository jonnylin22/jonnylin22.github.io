const username = 'jonnylin22';
const cacheKey = `public-repos-v1-${username}`;
const cacheDuration = 5 * 60 * 1000;
const list = document.getElementById('all-repos');
const message = document.getElementById('repo-status');
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

async function fetchRepositories() {
    const repos = [];
    for (let page = 1; ; page++) {
        const response = await fetch(
            `https://api.github.com/users/${username}/repos?sort=pushed&direction=desc&per_page=100&page=${page}`,
            { signal: AbortSignal.timeout(12000) }
        );
        if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
        const batch = await response.json();
        for (const repo of batch) {
            if (repo.private) continue;
            repos.push({
                name: repo.name,
                description: repo.description,
                language: repo.language,
                fork: repo.fork,
                stars: repo.stargazers_count,
                forks: repo.forks_count,
                pushed: repo.pushed_at || repo.created_at
            });
        }
        if (batch.length < 100) return repos;
    }
}

function renderRepositories(repos) {
    const cards = repos.map(repo => {
        const card = document.createElement('a');
        card.href = `https://github.com/${username}/${encodeURIComponent(repo.name)}`;
        const title = document.createElement('strong');
        title.textContent = repo.name;
        const details = document.createElement('small');
        details.textContent = [
            repo.fork && 'Forked',
            repo.language,
            `${repo.stars} ${repo.stars === 1 ? 'star' : 'stars'}`,
            `${repo.forks} ${repo.forks === 1 ? 'fork' : 'forks'}`,
            `Updated ${dateFormat.format(new Date(repo.pushed))}`
        ].filter(Boolean).join(' · ');
        card.append(title, repo.description || '', details);
        return card;
    });
    list.replaceChildren(...cards);
    message.textContent = cards.length ? 'Most recently pushed first.' : 'No public repositories yet.';
}

async function loadRepositories() {
    message.textContent = 'Loading public repositories…';
    let cachedAt;
    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (cached) {
            renderRepositories(cached.repos);
            cachedAt = cached.savedAt;
            if (Date.now() - cachedAt < cacheDuration) return;
        }
    } catch {
        // Storage may be disabled or contain invalid data. Continue online.
    }

    try {
        const repos = await fetchRepositories();
        renderRepositories(repos);
        try {
            localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), repos }));
        } catch {
            // The live list still works without browser storage.
        }
    } catch {
        message.textContent = cachedAt
            ? `GitHub is unavailable. Showing the list saved on ${dateFormat.format(new Date(cachedAt))}.`
            : 'Couldn’t load the list here. You can still view it on GitHub below.';
    }
}

loadRepositories();
