(() => {
  const pages = [
    ['index.html', 'Home'], ['receptionist.html', 'Receptionist Demo'],
    ['modules.html', 'Modules'], ['hooks.html', 'Hooks'], ['pricing.html', 'Pricing'],
    ['sandbox.html', 'Sandbox'], ['trial.html', 'Voice Trial'], ['roi.html', 'ROI Calculator'],
    ['knowledge.html', 'Integrations'], ['objections.html', 'Human Handoff'],
    ['escrow.html', 'Guarantee Terms'], ['founder.html', 'Founder'], ['team.html', 'Team'],
    ['support.html', 'Support'], ['onboarding.html', 'Onboarding'], ['vip.html', 'Activation'],
    ['portal.html', 'Client Portal']
  ];
  const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const nav = pages.map(([href, label]) =>
    `<a href="/${href}"${href === current ? ' aria-current="page"' : ''}>${label}</a>`).join('');

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('garfield-shell');

    // Remove the inconsistent urgency strip and duplicated page navigation.
    document.querySelectorAll('body > div.animate-pulse').forEach(el => el.remove());
    const main = document.querySelector('main');
    if (main) {
      if (!main.id) main.id = 'main-content';
      const first = main.firstElementChild;
      if (first && first.querySelectorAll('a[href$=".html"]').length >= 8) first.remove();
    }

    const skip = document.createElement('a');
    skip.className = 'garfield-skip';
    skip.href = '#main-content';
    skip.textContent = 'Skip to content';
    document.body.prepend(skip);

    const header = document.createElement('header');
    header.className = 'garfield-shell-header';
    header.innerHTML = `
      <div class="garfield-shell-inner">
        <a class="garfield-brand" href="/index.html" aria-label="Garfield AI Executive home">
          <span class="garfield-brand-mark" aria-hidden="true">👑</span>
          <span><strong>GARFIELD AI EXECUTIVE</strong><small>AI Receptionist &amp; Lead Capture</small></span>
        </a>
        <div class="garfield-shell-actions">
          <a class="secondary" href="/portal.html">Client Portal</a>
          <a class="primary" href="/receptionist.html">Try the Demo</a>
        </div>
      </div>
      <nav class="garfield-shell-nav" aria-label="Primary">
        <div class="garfield-shell-nav-inner">${nav}</div>
      </nav>`;

    const oldHeader = document.querySelector('body > header');
    if (oldHeader && !['portal.html', 'receptionist.html'].includes(current)) oldHeader.replaceWith(header);
    else skip.after(header);

    document.querySelectorAll('body > footer').forEach(el => el.remove());
    const footer = document.createElement('footer');
    footer.className = 'garfield-shell-footer';
    footer.innerHTML = `
      <div class="garfield-shell-footer-inner">
        <nav aria-label="Footer">
          <a href="/index.html">Home</a><a href="/modules.html">Modules</a>
          <a href="/pricing.html">Pricing</a><a href="/support.html">Support</a>
          <a href="/founder.html">Founder</a><a href="/privacy.html">Privacy Policy</a>
          <a href="/terms.html">Terms of Service</a>
        </nav>
        <p>© 2026 Chenghan Yang · Garfield AI Executive. Demo results and plan terms are described on each page; no revenue outcome is guaranteed.</p>
      </div>`;
    document.body.append(footer);

    const active = header.querySelector('[aria-current="page"]');
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
})();
