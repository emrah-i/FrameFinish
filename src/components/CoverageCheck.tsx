import { createSignal, Match, Show, Switch } from 'solid-js';
import { checkCoverage, type Coverage } from '../shared/coverage';
import { Icon } from './Icon';

export function CoverageCheck(props: { onResult: (result?: Coverage) => void }) {
  const [result, setResult] = createSignal<Coverage>();
  let input!: HTMLInputElement;

  function update(next?: Coverage) {
    setResult(next);
    props.onResult(next);
  }

  function when<Status extends Coverage['status']>(...statuses: Status[]) {
    const current = result();
    return current && (statuses as string[]).includes(current.status) ? current as Extract<Coverage, { status: Status }> : undefined;
  }

  return <form class="coverage-check rounded" novalidate onSubmit={event => {
    event.preventDefault();
    update(checkCoverage(input.value));
  }}>
    <label for="coverage-input">Not sure if you’re covered?</label>
    {/* Without a name, the field stays out of the URL if the form is sent before the page is ready. */}
    <div class="coverage-check-row">
      <input ref={input} id="coverage-input" class="rounded" type="text" autocomplete="off" maxlength={200}
        placeholder="ZIP code, city, or address" aria-describedby="coverage-result" onInput={() => { if (result()) update(); }} />
      <button class="button button-primary quote-action rounded" type="submit">Check</button>
    </div>
    <p id="coverage-result" class="coverage-result" role="status">
      <Switch>
        <Match when={when('served')}>{served => <>
          <Icon name="check" size={14} />
          <span>Yes, we serve {served().place}.<Show when={served().community}>{community => <>{' '}
            <a href={community().href}>View {community().city}</a></>}</Show></span>
        </>}</Match>
        <Match when={when('partial')}>{partial => <span>We serve part of {partial().place}. <a href="/contact">Contact us</a> to confirm your address.</span>}</Match>
        <Match when={when('outside')}>{outside => <span>{outside().place} isn’t in our service area. If you’re close by, <a href="/contact">contact us</a> to ask.</span>}</Match>
        <Match when={when('unclear')}>{unclear => <span>{unclear().hint}</span>}</Match>
      </Switch>
    </p>
  </form>;
}
