import { render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupRenderingTest } from 'ember-qunit';
import { module, test } from 'qunit';

import { stubReactEmbed } from 'irene/tests/helpers/react-embed-utils';

module('Integration | Modifier | react-component', function (hooks) {
  setupRenderingTest(hooks);
  stubReactEmbed(hooks);

  test('it hands a screen that is up the props it is given next', async function (assert) {
    this.set('props', { tab: 'overview' });

    await render(
      hbs`<div {{react-component name='Screen' props=this.props}}></div>`
    );

    assert.deepEqual(this.embeds[0].props, { tab: 'overview' });

    this.set('props', { tab: 'quantum' });
    await settled();

    assert.deepEqual(this.embeds[0].props, { tab: 'quantum' });
    assert.strictEqual(this.embeds.length, 1, 'it is not mounted again');
  });
});
