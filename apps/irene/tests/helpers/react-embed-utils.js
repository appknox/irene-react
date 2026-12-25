/**
 * Stands in for the React side's bundle, which a test does not build.
 *
 * Each screen mounted is recorded in `this.embeds`, with the name and the props it was mounted
 * with, and whether it has been taken down since.
 */
export function stubReactEmbed(hooks) {
  let original;

  hooks.beforeEach(function () {
    original = globalThis.__ireneEmbed;

    const embeds = [];

    this.embeds = embeds;

    globalThis.__ireneEmbed = {
      mountIreneComponent(element, { name, props, onReady }) {
        const embed = { name, props, isDestroyed: false };

        embeds.push(embed);
        element.dataset.testReactEmbed = name;
        onReady?.();

        return {
          update(nextProps) {
            embed.props = nextProps;
          },

          destroy() {
            embed.isDestroyed = true;
          },
        };
      },
    };
  });

  hooks.afterEach(function () {
    if (original === undefined) {
      delete globalThis.__ireneEmbed;
    } else {
      globalThis.__ireneEmbed = original;
    }
  });
}
