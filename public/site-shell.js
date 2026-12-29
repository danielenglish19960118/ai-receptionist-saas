document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('garfield-shell');
  document.querySelector('.garfield-shell-nav [aria-current="page"]')
    ?.scrollIntoView({ block: 'nearest', inline: 'center' });
});
