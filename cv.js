const sectionNav = document.querySelector('.cv-layout nav');
let links = [...sectionNav.querySelectorAll('a')];
let sections = links.map(link => document.querySelector(link.hash));

const headingObserver = new ResizeObserver(([heading]) => {
    heading.target.parentElement.style.setProperty("--heading-center", heading.contentRect.width / 2 + "px");
});

function alignEmblem() {
    headingObserver.disconnect();
    const heading = document.querySelector("#education h2");
    if (heading) headingObserver.observe(heading);
}
alignEmblem();

function highlightSection() {
    const offset = sectionNav.offsetHeight + 36;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const current = atEnd ? links.length - 1 : Math.max(0,
        sections.findLastIndex(section => section.getBoundingClientRect().top <=
            (window.innerWidth <= 900 ? offset : 48))
    );
    links.forEach((link, index) => {
        if (index === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    });
}

new ResizeObserver(() => {
    document.documentElement.style.setProperty('--nav-height', sectionNav.offsetHeight + 'px');
    highlightSection();
}).observe(sectionNav);
window.addEventListener('scroll', highlightSection, { passive: true });
highlightSection();

// Keep the HTML snapshot for offline use. Only load PDF.js for a changed PDF.
async function refreshCV() {
    const response = await fetch('resume.pdf', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Résumé unavailable');
    const data = new Uint8Array(await response.arrayBuffer());
    if (window.crypto.subtle) {
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
        const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
        if (hash === document.querySelector('.cv-layout').dataset.snapshot) return;
    }

    const pdf = await import('./vendor/pdfjs/pdf.min.mjs');
    pdf.GlobalWorkerOptions.workerSrc = './vendor/pdfjs/pdf.worker.min.mjs';
    const { renderResume } = await import('./resume-parser.mjs');
    const task = pdf.getDocument({ data });
    const pages = [];
    try {
        const doc = await task.promise;
        for (let n = 1; n <= doc.numPages; n++) {
            const page = await doc.getPage(n);
            pages.push((await page.getTextContent()).items);
        }
    } finally {
        await task.destroy();
    }

    const template = document.createElement('template');
    template.innerHTML = renderResume(pages);
    const contact = document.getElementById('contact');
    contact.parentElement.replaceChildren(contact, template.content);
    alignEmblem();
    sections = [...document.querySelectorAll('.cv-layout section')];
    links = sections.map(section => {
        const link = document.createElement('a');
        link.href = '#' + section.id;
        link.textContent = section.querySelector('h2').textContent;
        return link;
    });
    sectionNav.replaceChildren(...links);
    if (window.scrollY === 0) sections.find(section => '#' + section.id === location.hash)?.scrollIntoView();
    highlightSection();
}

if (location.protocol !== 'file:') {
    refreshCV().catch(error => {
        console.warn(error);
        const status = document.getElementById('cv-status');
        status.hidden = false;
        status.textContent = 'Showing a saved CV. Check the PDF above for the latest details.';
    });
}
