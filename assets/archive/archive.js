(() => {
  const unlockKey = 'find0utt.signal-01';
  function unlocked() {
    if (location.hash === '#signal-01') return true;
    try { if (localStorage.getItem(unlockKey) === 'complete') return true; } catch {}
    try { return sessionStorage.getItem(unlockKey) === 'complete'; } catch { return false; }
  }
  const find = id => document.getElementById(id);
  if (!unlocked()) {
    find('locked').hidden = false;
    return;
  }

  const archiveRoot = new URL('../assets/archive/', location.href);
  const safeFile = /^[a-z0-9][a-z0-9_-]{0,79}\.pdf$/i;
  const safeCover = /^[a-z0-9][a-z0-9_-]{0,79}\.(?:png|jpe?g|webp|avif)$/i;
  const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const el = (tag, label, className) => {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  };
  function bookCard(book) {
    const card = el('li', '', 'book');
    const cover = el('div', '', 'cover');
    cover.setAttribute('aria-hidden', 'true');
    const icon = el('span', 'PDF / ARCHIVE FILE');
    cover.append(icon);
    if (book.cover) {
      const image = el('img');
      image.alt = '';
      image.addEventListener('load', () => { icon.hidden = true; image.hidden = false; }, {once:true});
      image.hidden = true;
      image.src = new URL(book.cover, archiveRoot).href;
      cover.append(image);
    }
    const copy = el('div', '', 'book-copy');
    copy.append(el('h2', book.title));
    if (book.author) copy.append(el('p', book.author));
    if (book.description) copy.append(el('p', book.description));
    const read = el('a', 'Read PDF', 'read');
    read.href = new URL(book.file, archiveRoot).href;
    read.setAttribute('aria-label', 'Read PDF: ' + book.title);
    copy.append(read);
    card.append(cover, copy);
    return card;
  }

  const result = find('readout');
  const search = find('book-search');
  find('archive-content').hidden = false;
  (async () => {
    try {
      const response = await fetch(new URL('catalog.json', archiveRoot));
      if (!response.ok) throw Error('Catalog not available');
      const source = await response.json();
      if (!Array.isArray(source)) throw Error('Invalid catalog');
      const books = [];
      for (const item of source) {
        if (!item || typeof item !== 'object') continue;
        const title = clean(item.title, 120);
        const file = clean(item.file, 90);
        const cover = clean(item.cover, 90);
        if (!title || !safeFile.test(file)) continue;
        books.push({ title, file, cover: safeCover.test(cover) ? cover : '',
          author: clean(item.author, 120), description: clean(item.description, 360) });
      }
      const shelf = find('books');
      const render = () => {
        const query = search.value.trim().toLocaleLowerCase();
        const shown = books.filter(book => (book.title + ' ' + book.author).toLocaleLowerCase().includes(query));
        shelf.replaceChildren(...shown.map(bookCard));
        result.textContent = books.length && !shown.length ? 'No titles found.' :
          shown.length + (shown.length === 1 ? ' book filed' : ' books filed');
      };
      find('empty').hidden = !!books.length;
      find('search-controls').hidden = !books.length;
      search.addEventListener('input', render);
      render();
    } catch {
      result.textContent = 'Could not load the catalog. Refresh the page to try again.';
    }
  })();
})();
