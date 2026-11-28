// Loads your webmcp.js, or a finished solution if the URL has ?step=N.
// Fallen behind? Open  /shop/?step=3  to jump to the end of Step 3.
import './shop.js';

const step = Number(new URLSearchParams(location.search).get('step'));

if (step >= 1 && step <= 5) {
  if (step >= 4) {
    // Step 4 is done in HTML. For the solution view we add the same attributes here.
    const form = document.querySelector('#letter-form');
    form.setAttribute('toolname', 'send-letter-to-santa');
    form.setAttribute('tooldescription',
      "Fill in a child's Christmas letter to Daidí na Nollag (Santa). The child reviews it and presses Send.");
    form.elements.wish.setAttribute('toolparamdescription',
      'What the child would like for Christmas, in their own words.');
  }
  const badge = document.createElement('div');
  badge.className = 'solution-badge';
  badge.textContent = `🎓 Showing solution: Step ${step}`;
  document.body.append(badge);
  await import(`../solutions/step-${step}/webmcp.js`);
} else {
  await import('./webmcp.js');
}
