// The demonstration line on the login and home pages, and the words for when the server cannot be
// reached on the login page. A file of the site, not a module: no module can draw on the login
// screen. It calls no server; it only looks at the address and at what is on the page.
(() => {
  const LINE = 'Demonstration. Made-up data. Not run by AMPATH. Not for patient care.';
  const spa = new URL('.', document.currentScript.src).pathname; // ".../openmrs/spa/"
  /** How long the login page may show neither its fields nor an error before we say so. */
  const PATIENCE = 20_000;
  const el = (tag, attributes = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  };
  const at = () => location.pathname.slice(spa.length).replace(/\/+$/, '');

  function line(where) {
    return el(
      'div',
      { id: 'o4-ampath-line', class: `o4-ampath-line o4-ampath-line-${where}` },
      ...(where === 'login' ? [el('img', { src: `${spa}ampath-logo.svg`, alt: '' })] : []),
      el('span', {}, LINE),
      ' ',
      el('a', { href: `${spa}what-this-is.html` }, 'What this is'),
    );
  }

  function noServer() {
    const again = el('button', { type: 'button', class: 'cds--btn cds--btn--primary' }, 'Try again');
    again.addEventListener('click', () => location.reload());
    return el(
      'main',
      { id: 'o4-ampath-no-server', role: 'main' },
      el('h1', {}, 'AMPATH demonstration on O4'),
      el('h2', {}, 'The OpenMRS server is not answering.'),
      el(
        'p',
        {},
        'On your own computer: open Terminal in the distribution’s folder and type ',
        el('code', {}, './start'),
        '. It says when the server is ready, or what is wrong. If you have just started it, ' +
          'give it a few minutes: this page goes away by itself once the server answers.',
      ),
      again,
      el('p', {}, `${LINE} `, el('a', { href: `${spa}what-this-is.html` }, 'What this is')),
    );
  }

  let waitingSince;
  function look() {
    const path = at();
    const onLogin = path === 'login' || path === 'login/location';
    const where = onLogin ? 'login' : path === 'home' || path === 'home/service-queues' ? 'home' : '';

    // No server: the app shows its own error page, or its "server is starting" page (it says that
    // of a stopped server too, so we say only what is known: it does not answer), or nothing at all
    // for a long while.
    const fields = document.querySelector('input[name="username"], input[type="radio"]');
    const failed = document.querySelector('.omrs-app-error, .omrs-server-starting');
    if (path === 'login' && !fields) waitingSince ??= Date.now();
    else waitingSince = undefined;
    const late = waitingSince !== undefined && Date.now() - waitingSince > PATIENCE;
    const gone = path === 'login' && !fields && (failed || late);
    const shown = document.getElementById('o4-ampath-no-server');
    if (gone && !shown) document.body.append(noServer());
    if (!gone && shown) shown.remove();
    document.documentElement.classList.toggle('o4-ampath-gone', Boolean(gone));

    document.documentElement.classList.toggle('o4-ampath-home', !gone && where === 'home');
    const old = document.getElementById('o4-ampath-line');
    const want = gone ? '' : where;
    if (old && !old.classList.contains(`o4-ampath-line-${want}`)) old.remove();
    if (want && !document.getElementById('o4-ampath-line')) document.body.prepend(line(want));
  }

  const start = () => {
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
    addEventListener('popstate', look);
    setInterval(look, 500);
    look();
  };
  if (document.body) start();
  else addEventListener('DOMContentLoaded', start);
})();
