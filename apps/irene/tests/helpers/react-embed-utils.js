import { settled } from '@ember/test-helpers';

/**
 * Stands in for the React bundle, which the tests do not build, and records each
 * screen irene asks it to mount in `this.reactScreens`.
 *
 * @param {NestedHooks} hooks - The module's hooks.
 */
export function setupReactEmbedStub(hooks) {
  let published;

  hooks.beforeEach(function () {
    const screens = [];

    published = globalThis.__ireneEmbed;

    globalThis.__ireneEmbed = {
      mountIreneComponent(element, options) {
        const screen = {
          name: options.name,
          props: options.props,
          navigate: options.onNavigate,
          element,
          destroyed: false,
        };

        screens.push(screen);

        return {
          update() {},
          destroy() {
            screen.destroyed = true;
          },
        };
      },
    };

    this.reactScreens = screens;
  });

  hooks.afterEach(function () {
    globalThis.__ireneEmbed = published;
  });
}

/**
 * Opens an address the way a row or a link of the mounted React screen does: the
 * screen asks irene for it, and irene transitions.
 *
 * @param {object[]} screens - The screens mounted so far, `this.reactScreens`.
 * @param {string} address - Where the row or link goes.
 */
export async function openFromReact(screens, address) {
  const screen = screens.at(-1);

  if (!screen || screen.destroyed) {
    throw new Error('No React screen is mounted to open an address from.');
  }

  screen.navigate(address);

  await settled();
}
