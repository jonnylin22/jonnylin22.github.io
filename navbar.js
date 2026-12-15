document.addEventListener('DOMContentLoaded', () => {
    document.body.insertAdjacentHTML('afterbegin', `
        <header>
            <a class="name" href="index.html">Jonathan Lin</a>
            <nav aria-label="Main">
                <a href="index.html">About</a>
                <a href="experience.html">Experience</a>
                <a href="projects.html">Projects</a>
                <a href="repositories.html">Repositories</a>
                <a href="resume.pdf">CV</a>
                <a href="photos.html">Photos</a>
                <a href="blog.html">Blog</a>
            </nav>
        </header>
    `);

    const page = location.pathname.split('/').pop() || 'index.html';
    const isProject = document.body.dataset.section === 'projects';
    const activeTab = isProject ? 'projects.html' : page;
    for (const link of document.querySelectorAll('header nav a')) {
        if (link.getAttribute('href') === activeTab) {
            link.setAttribute('aria-current', isProject ? 'location' : 'page');
        }
    }
});
