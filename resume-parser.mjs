// Text items in the same row share a baseline. Large gaps separate dates and locations.
function rows(items) {
    const lines = [];
    for (const item of items) {
        const text = item.str.replaceAll('\u200b', '').trim();
        if (!text) continue;
        const [, , , , x, y] = item.transform;
        let row = lines.at(-1);
        if (!row || Math.abs(y - row.y) > 3) {
            row = { y, columns: [''], end: x };
            lines.push(row);
        }
        const gap = x - row.end;
        if (gap > 14) row.columns.push('');
        const last = row.columns.length - 1;
        if (row.columns[last] && gap > 1) row.columns[last] += ' ';
        row.columns[last] += text;
        row.end = x + item.width;
    }
    return lines.map(row => row.columns);
}

const teamSites = new Map([
    ['CubeSat, UC Irvine', 'https://ucicubesat.com/'],
    ['CanSat, UC Irvine', 'https://www.cansatuci.com/']
]);

function entry(lines, bullets) {
    const fields = lines.flat();
    const index = fields.findIndex(field => /\d{4}\s*[-–—]\s*.+/i.test(field));
    if (index < 0) throw new Error('Missing date range in résumé entry');
    const [dates] = fields.splice(index, 1);
    const title = fields.shift();
    const site = teamSites.get(title);
    const heading = site ? `<a href="${site}" target="_blank" rel="noopener noreferrer">${title}</a>` : title;
    // A location shares the organization row when dates are on the role row.
    const location = lines[0].length === 2 && index >= 2 ? fields.shift() : '';
    const place = location ? `<small class="cv-location">${location}</small>` : '';
    const emblem = /^University of California,? Irvine$/i.test(title)
        ? '<img class="school-emblem" src="symbols/uci-symbol.png" width="90" height="90" alt="">'
        : '';
    const points = bullets.map(text => `<li>${text}</li>`).join('');
    return `<article><span>${dates}${place}${emblem}</span><div><h3>${heading}</h3>${fields.join(' · ')}
        ${points ? '<ul>' + points + '</ul>' : ''}</div></article>`;
}

function entries(lines) {
    let header = [], bullets = [], html = '';
    for (const columns of lines) {
        const text = columns.join(' ');
        if (/^[•●]/.test(text)) {
            bullets.push(text.slice(1).trim());
        } else if (bullets.length && columns.length === 1 && !/\d{4}/.test(text)) {
            bullets[bullets.length - 1] += ' ' + text;
        } else {
            if (bullets.length) {
                html += entry(header, bullets);
                header = [];
                bullets = [];
            }
            header.push(columns);
        }
    }
    return html + entry(header, bullets);
}

export function renderResume(pages) {
    const groups = new Map();
    let current = [];
    for (const line of pages.flatMap(rows)) {
        const [first] = line;
        if (/^(Education|Skills|Experience|Projects|Personal Projects|Activities)$/i.test(first)) {
            current = [];
            groups.set(first.toLowerCase(), current);
        } else {
            current.push(line.map(text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')));
        }
    }
    if (!groups.has('education') || !groups.has('experience')) throw new Error('Unknown résumé layout');
    let html = '';
    for (const [key, lines] of groups) {
        const title = key.replace(/\b\w/g, c => c.toUpperCase());
        let body;
        if (key === 'skills') {
            const skills = lines.map(cols => cols.join(' ')).join('\n').replace(/\n(?![^:\n]+:)/g, ' ');
            body = '<dl>' + skills.split('\n').map(skill => {
                const split = skill.indexOf(':');
                if (split < 0) throw new Error('Missing skill category');
                return `<dt>${skill.slice(0, split)}</dt><dd>${skill.slice(split + 1).trim()}</dd>`;
            }).join('') + '</dl>';
        } else {
            body = entries(lines);
        }
        html += `<section id="${key.replaceAll(' ', '-')}"><h2>${title}</h2>\n${body}</section>\n`;
    }
    return html;
}
