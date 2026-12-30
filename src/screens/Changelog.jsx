import { Logo } from '../ui/Logo.jsx';
import { changelogFor, VERSION, APP_NAME, STAGE } from '../lib/changelog.js';
import { learnPlayOn } from '../lib/native.js';
import { openSheet } from '../ui/kit.jsx';

export function openChangelog() {
  openSheet(() => <Changelog />, { title: "What's new" });
}

function Changelog() {
  return (
    <div class="changelog">
      <div class="cl-hero glass">
        <Logo size={40} class="cl-logo" />
        <div><b>{APP_NAME}</b> {STAGE && <span class="alpha-pill">{STAGE}</span>}<div class="muted small">Version {VERSION}. Thanks for helping shape it 💛</div></div>
      </div>
      {changelogFor(!learnPlayOn).map((r, i) => (
        <section class="cl-release" key={r.v}>
          <div class="cl-head">
            <span class={`cl-ver ${i === 0 ? 'new' : ''}`}>{r.v}</span>
            <b>{r.title}</b>
          </div>
          {r.was && <div class="muted small">was v{r.was}</div>}
          <ul>{r.items.map((it) => <li key={it}>{it}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}
